require('dotenv').config();

const mongoose = require('mongoose');

const User = require('./src/models/User');
const Organization = require('./src/models/Organization');
const Intern = require('./src/models/Intern');
const Task = require('./src/models/Task');
const Attendance = require('./src/models/Attendance');
const TaskSubmission = require('./src/models/TaskSubmission');
const AiInsight = require('./src/models/AiInsight');
const Evaluation = require('./src/models/Evaluation');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const user = await User.findOne({ email: 'yash@gmail.com' });
  if (!user) throw new Error('Yash user not found');

  const org = await Organization.findById(user.organizationId);
  if (!org) throw new Error('Organization not found');

  const intern = await Intern.findOne({
    userId: user._id,
    organizationId: org._id,
    internshipStatus: { $ne: 'TERMINATED' }
  }).sort({ startDate: -1 });

  if (!intern) throw new Error('Yash internship record not found');

  const mentor = await User.findOne({
    organizationId: org._id,
    role: 'MENTOR',
    status: 'ACTIVE'
  });

  if (mentor) {
    intern.mentorId = mentor._id;
    await intern.save();
  }

  // TASKS
  const taskData = [
    {
      taskCode: 'YASH-TEST-001',
      title: 'Python Programming Fundamentals',
      description: 'Complete Python basics and practical exercises.',
      status: 'COMPLETED',
      dueDate: '2026-11-24'
    },
    {
      taskCode: 'YASH-TEST-002',
      title: 'Database Design and SQL',
      description: 'Create database tables and practice SQL queries.',
      status: 'COMPLETED',
      dueDate: '2026-11-27'
    },
    {
      taskCode: 'YASH-TEST-003',
      title: 'React Dashboard Development',
      description: 'Develop a responsive dashboard using React.',
      status: 'IN_PROGRESS',
      dueDate: '2026-12-05'
    },
    {
      taskCode: 'YASH-TEST-004',
      title: 'AI Model Integration',
      description: 'Integrate an AI model into a sample application.',
      status: 'ASSIGNED',
      dueDate: '2026-12-10'
    }
  ];

  const tasks = [];

  for (const item of taskData) {
    let task = await Task.findOne({
      organizationId: org._id,
      internId: intern._id,
      taskCode: item.taskCode
    });

    if (!task) {
      task = await Task.create({
        organizationId: org._id,
        internId: intern._id,
        mentorId: mentor?._id,
        taskCode: item.taskCode,
        title: item.title,
        description: item.description,
        priority: 'MEDIUM',
        assignedDate: new Date('2026-11-21T00:00:00Z'),
        dueDate: new Date(item.dueDate + 'T23:59:59Z'),
        status: item.status
      });
    }

    tasks.push(task);
  }

  // TASK SUBMISSIONS FOR COMPLETED TASKS
  for (const task of tasks.filter(t => t.status === 'COMPLETED')) {
    const existing = await TaskSubmission.findOne({
      taskId: task._id,
      internId: intern._id
    });

    if (!existing) {
      await TaskSubmission.create({
        organizationId: org._id,
        taskId: task._id,
        internId: intern._id,
        submissionText: 'Completed the task and uploaded the work for review.',
        attemptNumber: 1,
        reviewStatus: 'APPROVED',
        reviewedBy: mentor?._id,
        reviewedAt: new Date(),
        score: 9,
        mentorComment: 'Good work. Task completed successfully.'
      });
    }
  }

  // ATTENDANCE: 5 PRESENT + 1 ABSENT
  const attendanceData = [
    ['2026-11-16', 'PRESENT'],
    ['2026-11-17', 'PRESENT'],
    ['2026-11-18', 'PRESENT'],
    ['2026-11-19', 'PRESENT'],
    ['2026-11-20', 'PRESENT'],
    ['2026-11-21', 'ABSENT']
  ];

  for (const [date, status] of attendanceData) {
    const attendanceDate = new Date(date + 'T00:00:00Z');

    await Attendance.updateOne(
      {
        organizationId: org._id,
        internId: intern._id,
        attendanceDate
      },
      {
        $setOnInsert: {
          organizationId: org._id,
          internId: intern._id,
          mentorId: mentor?._id,
          markedBy: mentor?._id || user._id,
          attendanceDate,
          status,
          workingHours: status === 'PRESENT' ? 8 : 0,
          remarks: 'Sample dashboard testing record'
        }
      },
      { upsert: true }
    );
  }

  // WEEKLY AI INSIGHTS: 70, 80, 90
  const weeklyData = [
    {
      weekStart: '2026-11-02',
      weekEnd: '2026-11-08',
      score: 70
    },
    {
      weekStart: '2026-11-09',
      weekEnd: '2026-11-15',
      score: 80
    },
    {
      weekStart: '2026-11-16',
      weekEnd: '2026-11-22',
      score: 90
    }
  ];

  for (const week of weeklyData) {
    await AiInsight.updateOne(
      {
        organizationId: org._id,
        internId: intern._id,
        weekStart: week.weekStart
      },
      {
        $set: {
          organizationId: org._id,
          internId: intern._id,
          weekStart: week.weekStart,
          weekEnd: week.weekEnd,
          generatedAt: new Date(week.weekEnd + 'T12:00:00Z'),
          modelName: 'Dashboard-Test',
          score: week.score,
          level: week.score >= 80 ? 'Good' : 'Developing',
          metricsSnapshot: {
            evaluationScore: week.score,
            taskCompletionPercent: 50,
            attendancePercent: 83.33,
            onTimeSubmissionPercent: 100
          },
          strengths: ['Consistent task participation', 'Practical problem solving'],
          improvementAreas: ['Improve technical documentation'],
          suggestions: ['Continue weekly coding practice'],
          summary: 'Sample weekly AI performance report for dashboard testing.'
        }
      },
      { upsert: true }
    );
  }

  // EVALUATION RECORD
  const existingEvaluation = await Evaluation.findOne({
    organizationId: org._id,
    internId: intern._id,
    comments: 'Sample evaluation created for dashboard testing.'
  });

  if (!existingEvaluation) {
    await Evaluation.create({
      organizationId: org._id,
      internId: intern._id,
      evaluatorId: mentor?._id || user._id,
      evaluationType: 'MID_TERM',
      overallScore: 80,
      criteria: [
        { name: 'Technical Skills', score: 85, comments: 'Good technical understanding.' },
        { name: 'Communication', score: 75, comments: 'Continue improving communication.' },
        { name: 'Problem Solving', score: 80, comments: 'Good analytical approach.' }
      ],
      strengths: ['Problem solving', 'Programming'],
      improvementAreas: ['Communication'],
      comments: 'Sample evaluation created for dashboard testing.'
    });
  }

  console.log('\n========== YASH TEST DATA CREATED ==========');
  console.log('Intern:', intern._id.toString());
  console.log('Mentor assigned:', mentor ? mentor.fullName : 'No active mentor found');
  console.log('Tasks:', tasks.length);
  console.log('Task submissions: checked/created');
  console.log('Attendance: 6 records checked/created');
  console.log('AI weekly scores: 70, 80, 90');
  console.log('Expected overall AI performance: 80/100');
  console.log('Evaluation: checked/created');
  console.log('============================================\n');

  await mongoose.disconnect();
})().catch(async error => {
  console.error('TEST DATA ERROR:', error);
  await mongoose.disconnect();
  process.exit(1);
});
