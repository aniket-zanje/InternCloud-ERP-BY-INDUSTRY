
const Task = require('../models/Task');
const AiInsight = require('../models/AiInsight');

const { getAttendanceSummary } = require('./attendance');
const { daysBetween } = require('./dates');
const { SUBMITTABLE, uiStatus } = require('./taskStatus');

const {
  CERT_MIN_ATTENDANCE,
  CERT_MIN_AI_SCORE
} = require('./internRules');

/** One place that computes every number the dashboard shows. */
async function getMetrics(ctx) {
  const { intern } = ctx;

  const [att, tasks, latestReport] = await Promise.all([
    getAttendanceSummary(intern),

    Task.find({
      organizationId: intern.organizationId,
      internId: intern._id
    })
      .select('title status dueDate')
      .sort({ dueDate: 1 })
      .lean(),

    AiInsight.findOne({
      organizationId: intern.organizationId,
      internId: intern._id
    })
      .sort({ weekStart: -1, generatedAt: -1 })
      .select('score')
      .lean()
  ]);

  const total = daysBetween(att.startKey, att.endKey) + 1;

  const elapsed = Math.min(
    Math.max(daysBetween(att.startKey, att.today) + 1, 0),
    total
  );

  const completed =
    intern.internshipStatus === 'COMPLETED' ||
    att.today > att.endKey;

  return {
    att,
    tasks,

    totalDays: total,
    elapsedDays: elapsed,
    completed,

    progressPercent: completed
      ? 100
      : Math.round((elapsed / total) * 100),

    daysRemaining: completed ? 0 : total - elapsed,

    pendingCount: tasks.filter(
      (t) => SUBMITTABLE.includes(t.status)
    ).length,

    tasksDone: tasks.filter(
      (t) => uiStatus(t.status) !== 'pending'
    ).length,

    tasksTotal: tasks.length,

    // Use the latest saved weekly AI report.
    aiScore: Number.isFinite(latestReport?.score)
      ? latestReport.score
      : null
  };
}

const buildCriteria = (m) => [
  {
    label: 'Internship duration completed',
    met: m.completed
  },
  {
    label: `Attendance of at least ${CERT_MIN_ATTENDANCE}% (yours: ${m.att.pct}%)`,
    met: m.att.pct >= CERT_MIN_ATTENDANCE
  },
  {
    label: 'All assigned tasks submitted',
    met: m.pendingCount === 0
  },
  {
    label: `AI score of ${CERT_MIN_AI_SCORE} or above (yours: ${m.aiScore ?? 'Not available'})`,
    met: Number.isFinite(m.aiScore) &&
      m.aiScore >= CERT_MIN_AI_SCORE
  }
];

module.exports = {
  getMetrics,
  buildCriteria
};
