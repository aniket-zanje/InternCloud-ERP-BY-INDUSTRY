
require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('./src/config/db');

const Intern = require('./src/models/Intern');
const AiInsight = require('./src/models/AiInsight');

const {
  calculateWeeklyMetrics
} = require('./src/services/weeklyMetricsService');

const {
  generateWeeklyReport
} = require('./src/services/weeklyAiAnalysisService');

const { todayKey } = require('./src/utils/dates');

function addDays(dateKey, amount) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + amount));
  return date.toISOString().slice(0, 10);
}

// Return completed Monday-Sunday weeks from the intern's start date.
function getCompletedWeeks(startDate) {
  const today = todayKey();

  const [year, month, day] = today.split('-').map(Number);
  const todayDate = new Date(Date.UTC(year, month - 1, day));
  const weekday = todayDate.getUTCDay();

  const latestSunday = weekday === 0
    ? today
    : addDays(today, -weekday);

  const startKey = require('./src/utils/dates').toKey(startDate);

  const [startYear, startMonth, startDay] = startKey.split('-').map(Number);
  const start = new Date(Date.UTC(startYear, startMonth - 1, startDay));
  const startWeekday = start.getUTCDay();

  const firstMonday = startWeekday === 1
    ? startKey
    : addDays(startKey, startWeekday === 0 ? 1 : 8 - startWeekday);

  const weeks = [];

  for (
    let weekStart = firstMonday;
    weekStart <= latestSunday;
    weekStart = addDays(weekStart, 7)
  ) {
    const weekEnd = addDays(weekStart, 6);

    if (weekEnd <= latestSunday) {
      weeks.push({ weekStart, weekEnd });
    }
  }

  return weeks;
}

async function backfillReports() {
  try {
    await connectDB();

    const interns = await Intern.find({
      internshipStatus: 'ACTIVE'
    });

    console.log(`Active interns found: ${interns.length}`);

    let generated = 0;
    let skipped = 0;
    let failed = 0;

    for (const intern of interns) {
      console.log(`\nProcessing intern: ${intern._id}`);

      const weeks = getCompletedWeeks(intern.startDate);

      for (const week of weeks) {
        try {
          const existing = await AiInsight.findOne({
            organizationId: intern.organizationId,
            internId: intern._id,
            weekStart: week.weekStart
          }).select('_id').lean();

          if (existing) {
            console.log(`SKIPPED ${week.weekStart}: report already exists`);
            skipped++;
            continue;
          }

          // The following Monday makes the metrics service select
          // the preceding completed Monday-Sunday week.
          const referenceDate = new Date(
            `${addDays(week.weekEnd, 1)}T12:00:00+05:30`
          );

          const weeklyData = await calculateWeeklyMetrics(
            intern,
            referenceDate
          );

          const metrics = weeklyData.metrics;

          const hasActivity =
            metrics.tasksDue > 0 ||
            metrics.submittedTasks > 0 ||
            metrics.attendance.totalMarkedDays > 0;

          if (!hasActivity || weeklyData.score === null) {
            console.log(`SKIPPED ${week.weekStart}: no meaningful activity`);
            skipped++;
            continue;
          }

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
    console.log('HISTORICAL REPORT BACKFILL FINISHED');
    console.log(`Generated: ${generated}`);
    console.log(`Skipped: ${skipped}`);
    console.log(`Failed: ${failed}`);
    console.log('====================================');
  } catch (error) {
    console.error('Backfill failed:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

backfillReports();
