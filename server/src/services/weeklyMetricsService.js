
const Task = require('../models/Task');
const TaskSubmission = require('../models/TaskSubmission');
const Attendance = require('../models/Attendance');
const Evaluation = require('../models/Evaluation');

const { toKey, TZ } = require('../utils/dates');

// Scoring formula version
const SCORING_VERSION = 2;

// Weekly performance weights
const SCORE_WEIGHTS = {
  taskCompletion: 0.35,
  attendance: 0.25,
  evaluation: 0.25,
  onTimeSubmission: 0.15
};

// Add or subtract calendar days safely.
function addDays(dateKey, amount) {
  const [year, month, day] = dateKey.split('-').map(Number);

  const date = new Date(
    Date.UTC(year, month - 1, day + amount)
  );

  return date.toISOString().slice(0, 10);
}

// Get the most recently fully completed Monday-Sunday week.
function getLastCompletedWeek(referenceDate = new Date()) {
  const today = toKey(referenceDate);

  const [year, month, day] = today.split('-').map(Number);

  const weekday = new Date(
    Date.UTC(year, month - 1, day)
  ).getUTCDay();

  // Sunday is day 0.
  // If today is Sunday, use the previous Sunday.
  const daysSinceCompletedSunday = weekday === 0
    ? 7
    : weekday;

  const weekEnd = addDays(
    today,
    -daysSinceCompletedSunday
  );

  const weekStart = addDays(weekEnd, -6);

  return {
    weekStart,
    weekEnd
  };
}

// Convert an IST date key to its ending instant.
function getWeekEndDate(weekEnd) {
  return new Date(`${weekEnd}T23:59:59.999+05:30`);
}

// Determine performance level.
function getLevel(score) {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Good';
  if (score >= 50) return 'Average';

  return 'Needs Improvement';
}

// Calculate weekly performance score.
// Missing metrics are excluded and remaining weights normalized.
function calculatePerformanceScore({
  taskCompletionPercent,
  attendancePercent,
  evaluationScore,
  onTimeSubmissionPercent
}) {
  const weightedMetrics = [
    {
      name: 'taskCompletion',
      value: taskCompletionPercent,
      weight: SCORE_WEIGHTS.taskCompletion
    },
    {
      name: 'attendance',
      value: attendancePercent,
      weight: SCORE_WEIGHTS.attendance
    },
    {
      name: 'evaluation',
      value: evaluationScore,
      weight: SCORE_WEIGHTS.evaluation
    },
    {
      name: 'onTimeSubmission',
      value: onTimeSubmissionPercent,
      weight: SCORE_WEIGHTS.onTimeSubmission
    }
  ].filter(
    ({ value }) =>
      typeof value === 'number' &&
      Number.isFinite(value) &&
      value >= 0 &&
      value <= 100
  );

  const totalWeight = weightedMetrics.reduce(
    (sum, metric) => sum + metric.weight,
    0
  );

  const weightedScore = weightedMetrics.reduce(
    (sum, metric) =>
      sum + metric.value * metric.weight,
    0
  );

  const score = totalWeight > 0
    ? Math.round(weightedScore / totalWeight)
    : null;

  return {
    score,
    availableMetrics: weightedMetrics.map(
      (metric) => metric.name
    ),
    totalWeight
  };
}

// Calculate weekly performance metrics for an intern.
async function calculateWeeklyMetrics(
  intern,
  referenceDate = new Date()
) {
  if (!intern || !intern._id || !intern.organizationId) {
    throw new Error('Valid intern details are required');
  }

  const { weekStart, weekEnd } =
    getLastCompletedWeek(referenceDate);

  const weekEndDate = getWeekEndDate(weekEnd);

  // 1. Fetch tasks assigned to this intern.
  const allTasks = await Task.find({
    organizationId: intern.organizationId,
    internId: intern._id
  }).lean();

  // 2. Count tasks whose due dates fall within the reporting week.
  const weeklyTasks = allTasks.filter((task) => {
    if (!task.dueDate) return false;

    const dueKey = toKey(task.dueDate);

    return dueKey >= weekStart && dueKey <= weekEnd;
  });

  const taskIds = weeklyTasks.map((task) => task._id);

  // 3. Fetch submissions received by the end of the reporting week.
  const submissions = taskIds.length
    ? await TaskSubmission.find({
        organizationId: intern.organizationId,
        internId: intern._id,
        taskId: { $in: taskIds },
        submittedAt: { $lte: weekEndDate }
      })
        .select(
          'taskId attemptNumber submittedAt reviewStatus reviewedAt'
        )
        .sort({
          taskId: 1,
          attemptNumber: -1,
          submittedAt: -1
        })
        .lean()
    : [];

  // 4. Keep the latest submission attempt for each task.
  const latestSubmissions = new Map();

  for (const submission of submissions) {
    const taskId = String(submission.taskId);

    if (!latestSubmissions.has(taskId)) {
      latestSubmissions.set(taskId, submission);
    }
  }

  // 5. Count review statuses.
  const reviewCounts = {
    approved: 0,
    rejected: 0,
    revisionRequired: 0,
    pending: 0
  };

  let submittedCount = 0;
  let onTimeCount = 0;
  let lateCount = 0;

  for (const task of weeklyTasks) {
    const submission = latestSubmissions.get(
      String(task._id)
    );

    if (!submission) continue;

    // A review after the reporting week must not affect
    // this week's historical report.
    const reviewedWithinWeek =
      submission.reviewedAt &&
      new Date(submission.reviewedAt) <= weekEndDate;

    const effectiveStatus = reviewedWithinWeek
      ? submission.reviewStatus
      : 'PENDING';

    if (effectiveStatus === 'APPROVED') {
      reviewCounts.approved++;
    } else if (effectiveStatus === 'REJECTED') {
      reviewCounts.rejected++;
    } else if (effectiveStatus === 'REVISION_REQUIRED') {
      reviewCounts.revisionRequired++;
    } else {
      reviewCounts.pending++;
    }

    // 6. Calculate submission timing using calendar dates.
    if (submission.submittedAt && task.dueDate) {
      submittedCount++;

      const submittedKey = toKey(submission.submittedAt);
      const dueKey = toKey(task.dueDate);

      if (submittedKey <= dueKey) {
        onTimeCount++;
      } else {
        lateCount++;
      }
    }
  }

  // 7. Fetch attendance records.
  const allAttendance = await Attendance.find({
    organizationId: intern.organizationId,
    internId: intern._id
  })
    .select('attendanceDate status')
    .lean();

  const weeklyAttendance = allAttendance.filter((record) => {
    if (!record.attendanceDate) return false;

    const dateKey = toKey(record.attendanceDate);

    return dateKey >= weekStart && dateKey <= weekEnd;
  });

  let present = 0;
  let absent = 0;
  let leave = 0;
  let halfDay = 0;

  for (const record of weeklyAttendance) {
    if (record.status === 'PRESENT') {
      present++;
    } else if (record.status === 'ABSENT') {
      absent++;
    } else if (record.status === 'LEAVE') {
      leave++;
    } else if (record.status === 'HALF_DAY') {
      halfDay++;
    }
  }

  const attendanceDays =
    present + absent + leave + halfDay;

  const attendancePercent = attendanceDays
    ? Math.round(
        ((present + halfDay * 0.5) / attendanceDays) * 100
      )
    : null;

  // 8. Fetch evaluations recorded during the reporting week.
  const allEvaluations = await Evaluation.find({
    organizationId: intern.organizationId,
    internId: intern._id
  })
    .select('overallScore evaluatedAt')
    .lean();

  const weeklyEvaluations = allEvaluations.filter((evaluation) => {
    if (!evaluation.evaluatedAt) return false;

    const dateKey = toKey(evaluation.evaluatedAt);

    return dateKey >= weekStart && dateKey <= weekEnd;
  });

  const validScores = weeklyEvaluations
    .map((evaluation) => evaluation.overallScore)
    .filter(
      (score) =>
        typeof score === 'number' &&
        Number.isFinite(score) &&
        score >= 0 &&
        score <= 100
    );

  const evaluationScore = validScores.length
    ? Math.round(
        validScores.reduce((sum, score) => sum + score, 0) /
        validScores.length
      )
    : null;

  // 9. Calculate task completion percentage.
  // Only mentor-approved tasks count as completed.
  const taskCompletionPercent = weeklyTasks.length
    ? Math.round(
        (reviewCounts.approved / weeklyTasks.length) * 100
      )
    : null;

  // Calculate on-time submission percentage.
  const onTimeSubmissionPercent = submittedCount
    ? Math.round(
        (onTimeCount / submittedCount) * 100
      )
    : null;

  // 10. Calculate normalized weekly performance score.
  const performanceResult = calculatePerformanceScore({
    taskCompletionPercent,
    attendancePercent,
    evaluationScore,
    onTimeSubmissionPercent
  });

  const { score, availableMetrics, totalWeight } =
    performanceResult;

  // 11. Return weekly performance metrics.
  return {
    weekStart,
    weekEnd,
    timezone: TZ,

    score,

    level: score === null
      ? 'Not Available'
      : getLevel(score),

    scoringVersion: SCORING_VERSION,

    scoringDetails: {
      weights: SCORE_WEIGHTS,
      availableMetrics,
      totalWeight
    },

    metrics: {
      tasksDue: weeklyTasks.length,

      approvedTasks: reviewCounts.approved,
      rejectedSubmissions: reviewCounts.rejected,
      revisionRequired: reviewCounts.revisionRequired,
      pendingReviews: reviewCounts.pending,

      submittedTasks: submittedCount,
      lateSubmissions: lateCount,
      onTimeSubmissions: onTimeCount,

      taskCompletionPercent,
      onTimeSubmissionPercent,

      attendance: {
        present,
        absent,
        leave,
        halfDay,
        totalMarkedDays: attendanceDays,
        percentage: attendancePercent
      },

      evaluationScore,
      evaluationCount: validScores.length
    }
  };
}

module.exports = {
  calculateWeeklyMetrics,
  calculatePerformanceScore,
  getLastCompletedWeek,
  SCORE_WEIGHTS,
  SCORING_VERSION
};