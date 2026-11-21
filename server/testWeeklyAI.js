
require('dotenv').config();

const mongoose = require('mongoose');
const Intern = require('./src/models/Intern');
const AiInsight = require('./src/models/AiInsight');
const {
  generateWeeklyReport
} = require('./src/services/weeklyAiAnalysisService');

async function testWeeklyAI() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected');

    const intern = await Intern.findOne({
      internshipStatus: 'ACTIVE'
    });

    if (!intern) {
      console.log('No active intern found');
      return;
    }

    console.log('Generating weekly AI report...');

    const report = await generateWeeklyReport(intern);

    console.log('\nAI REPORT GENERATED SUCCESSFULLY');
    console.log(JSON.stringify(report, null, 2));

    const count = await AiInsight.countDocuments({
      organizationId: intern.organizationId,
      internId: intern._id,
      weekStart: report.weekStart
    });

    console.log('\nReports saved for this intern and week:', count);

  } catch (error) {
    console.error('Weekly AI test failed:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

testWeeklyAI();
