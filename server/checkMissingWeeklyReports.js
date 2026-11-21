
require('dotenv').config();

const mongoose = require('mongoose');

const Intern = require('./src/models/Intern');
const AiInsight = require('./src/models/AiInsight');

const { getCompletedWeeks } = require(
  './src/services/weeklyReportRecoveryService'
);

async function checkMissingWeeklyReports() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected successfully.\n');

    const interns = await Intern.find({
      internshipStatus: 'ACTIVE'
    }).lean();

    console.log(`Active interns found: ${interns.length}`);

    let totalMissing = 0;
    let totalExisting = 0;

    for (const intern of interns) {
      console.log('\n-----------------------------------');
      console.log(`Intern ID: ${intern._id}`);
      console.log(`Internship start: ${intern.startDate}`);
      console.log('-----------------------------------');

      const weeks = getCompletedWeeks(intern.startDate);

      for (const week of weeks) {
        const existing = await AiInsight.findOne({
          organizationId: intern.organizationId,
          internId: intern._id,
          weekStart: week.weekStart
        })
          .select('_id score')
          .lean();

        if (existing) {
          console.log(
            `EXISTS: ${week.weekStart} to ${week.weekEnd} | Score: ${existing.score}`
          );

          totalExisting++;
        } else {
          console.log(
            `MISSING: ${week.weekStart} to ${week.weekEnd}`
          );

          totalMissing++;
        }
      }
    }

    console.log('\n===================================');
    console.log('READ-ONLY INSPECTION COMPLETE');
    console.log(`Existing reports: ${totalExisting}`);
    console.log(`Missing reports: ${totalMissing}`);
    console.log('===================================');

  } catch (error) {
    console.error('Inspection failed:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

checkMissingWeeklyReports();
