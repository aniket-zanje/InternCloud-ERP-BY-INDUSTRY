
require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('./src/config/db');

const Intern = require('./src/models/Intern');
const Task = require('./src/models/Task');
const TaskSubmission = require('./src/models/TaskSubmission');
const Attendance = require('./src/models/Attendance');

const { toKey, TZ } = require('./src/utils/dates');

function getMonday(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = date.getUTCDay();
  date.setUTCDate(date.getUTCDate() - (weekday === 0 ? 6 : weekday - 1));
  return date.toISOString().slice(0, 10);
}

function addDays(dateKey, amount) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + amount));
  return date.toISOString().slice(0, 10);
}

async function checkHistory() {
  try {
    await connectDB();

    const interns = await Intern.find({
      internshipStatus: 'ACTIVE'
    });

    for (const intern of interns) {
      const filter = {
        organizationId: intern.organizationId,
        internId: intern._id
      };

      const [tasks, submissions, attendance] = await Promise.all([
        Task.find(filter).select('dueDate').lean(),
        TaskSubmission.find(filter).select('submittedAt').lean(),
        Attendance.find(filter).select('attendanceDate').lean()
      ]);

      const weeklyData = new Map();

      function addRecord(date, type) {
        if (!date) return;

        const key = toKey(date);
        const monday = getMonday(key);

        if (!weeklyData.has(monday)) {
          weeklyData.set(monday, {
            weekStart: monday,
            weekEnd: addDays(monday, 6),
            tasks: 0,
            submissions: 0,
            attendance: 0
          });
        }

        weeklyData.get(monday)[type]++;
      }

      tasks.forEach(item => addRecord(item.dueDate, 'tasks'));
      submissions.forEach(item => addRecord(item.submittedAt, 'submissions'));
      attendance.forEach(item => addRecord(item.attendanceDate, 'attendance'));

      console.log('\n====================================');
      console.log(`Intern: ${intern._id}`);
      console.log(`Timezone: ${TZ}`);
      console.log('WEEKLY ACTIVITY');
      console.log('====================================');

      const weeks = [...weeklyData.values()]
        .sort((a, b) => a.weekStart.localeCompare(b.weekStart));

      for (const week of weeks) {
        console.log(
          `${week.weekStart} to ${week.weekEnd} | ` +
          `Tasks: ${week.tasks} | ` +
          `Submissions: ${week.submissions} | ` +
          `Attendance: ${week.attendance}`
        );
      }
    }
  } catch (error) {
    console.error('History check failed:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

checkHistory();
