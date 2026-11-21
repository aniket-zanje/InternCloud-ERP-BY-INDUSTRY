
const Intern = require('../models/Intern');
const AiInsight = require('../models/AiInsight');

const {
  calculateWeeklyMetrics
} = require('./weeklyMetricsService');

const {
  generateWeeklyReport
} = require('./weeklyAiAnalysisService');

const { todayKey, toKey } = require('../utils/dates');

// Add or subtract calendar days safely.
function addDays(dateKey, amount) {
  const [year, month, day] = dateKey.split('-').map(Number);

  const date = new Date(
    Date.UTC(year, month - 1, day + amount)
  );

  return date.toISOString().slice(0, 10);
}

// Get all fully completed Monday-Sunday weeks
// from the intern's start date.
function getCompletedWeeks(startDate) {
  const today = todayKey();

  const [year, month, day] = today.split('-').map(Number);

  const todayDate = new Date(
    Date.UTC(year, month - 1, day)
  );

  const weekday = todayDate.getUTCDay();

  // Never include the current Sunday because it is not
  // fully completed until Monday begins.
  const latestSunday = weekday === 0
    ? addDays(today, -7)
    : addDays(today, -weekday);

  const startKey = toKey(startDate);

  const [startYear, startMonth, startDay] = startKey
    .split('-')
    .map(Number);

  const start = new Date(
    Date.UTC(startYear, startMonth - 1, startDay)
  );

  const startWeekday = start.getUTCDay();

  // Start from the first Monday on or after internship start.
  const firstMonday = startWeekday === 1
    ? startKey
    : addDays(
        startKey,
        startWeekday === 0 ? 1 : 8 - startWeekday
      );

  const weeks = [];

  for (
    let weekStart = firstMonday;
    weekStart <= latestSunday;
    weekStart = addDays(weekStart, 7)
  ) {
    const weekEnd = addDays(weekStart, 6);

    if (weekEnd <= latestSunday) {
      weeks.push({
        weekStart,
        weekEnd
      });
    }
  }

  return weeks;
}

// Generate reports for completed weeks that are missing.
async function recoverMissingWeeklyReports() {
  const interns = await Intern.find({
    internshipStatus: 'ACTIVE'
  });

  console.log(
    `Recovery: active interns found: ${interns.length}`
  );

  let generated = 0;
  let skipped = 0;
  let failed = 0;

  for (const intern of interns) {
    console.log(`\nChecking intern: ${intern._id}`);

    const weeks = getCompletedWeeks(intern.startDate);

    for (const week of weeks) {
      try {
        // Check whether this week's report already exists.
        const existing = await AiInsight.findOne({
          organizationId: intern.organizationId,
          internId: intern._id,
          weekStart: week.weekStart
        })
          .select('_id')
          .lean();

        if (existing) {
          console.log(
            `SKIPPED ${week.weekStart}: report already exists`
          );

          skipped++;
          continue;
        }

        // Use the following Monday to calculate this exact week.
        const referenceDate = new Date(
          `${addDays(week.weekEnd, 1)}T12:00:00+05:30`
        );

        // Calculate metrics before calling Groq.
        const weeklyData = await calculateWeeklyMetrics(
          intern,
          referenceDate
        );

        const metrics = weeklyData.metrics;

        // Include evaluations as valid activity too.
        const hasActivity =
          metrics.tasksDue > 0 ||
          metrics.submittedTasks > 0 ||
          metrics.attendance.totalMarkedDays > 0 ||
          metrics.evaluationCount > 0;

        if (!hasActivity || weeklyData.score === null) {
          console.log(
            `SKIPPED ${week.weekStart}: no meaningful activity`
          );

          skipped++;
          continue;
        }

        // Generate and save the missing report.
        const report = await generateWeeklyReport(
          intern,
          referenceDate
        );

        console.log(
          `GENERATED ${report.weekStart} to ${report.weekEnd} | Score: ${report.score ?? 'N/A'}`
        );

        generated++;

      } catch (error) {
        console.error(
          `FAILED ${week.weekStart}: ${error.message}`
        );

        failed++;
      }
    }
  }

  console.log('\n====================================');
  console.log('WEEKLY REPORT RECOVERY FINISHED');
  console.log(`Generated: ${generated}`);
  console.log(`Skipped: ${skipped}`);
  console.log(`Failed: ${failed}`);
  console.log('====================================');

  return {
    generated,
    skipped,
    failed
  };
}

module.exports = {
  recoverMissingWeeklyReports,
  getCompletedWeeks
};
