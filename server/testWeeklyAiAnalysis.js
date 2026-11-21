
require('dotenv').config();

const mongoose = require('mongoose');

const Intern = require('./src/models/Intern');
const AiInsight = require('./src/models/AiInsight');

const {
  generateWeeklyReport
} = require('./src/services/weeklyAiAnalysisService');

async function testWeeklyAiAnalysis() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected successfully.');

    // Find the existing active intern.
    const intern = await Intern.findOne({
      internshipStatus: 'ACTIVE'
    });

    if (!intern) {
      throw new Error('No active intern found.');
    }

    // Test an existing completed week.
    const referenceDate = new Date(
      '2026-11-16T00:00:00+05:30'
    );

    const existingReport = await AiInsight.findOne({
      organizationId: intern.organizationId,
      internId: intern._id,
      weekStart: '2026-11-09'
    });

    if (!existingReport) {
      throw new Error(
        'Expected existing report for 2026-11-09 was not found.'
      );
    }

    const originalGeneratedAt = existingReport.generatedAt;

    console.log('\nStarting Groq analysis test...');

    const report = await generateWeeklyReport(
      intern,
      referenceDate
    );

    console.log('\nReport generation function completed.');

    // Verify that the existing report was not overwritten.
    const savedReport = await AiInsight.findOne({
      organizationId: intern.organizationId,
      internId: intern._id,
      weekStart: '2026-11-09'
    });

    if (!savedReport) {
      throw new Error('Report not found after test.');
    }

    const reportUnchanged =
      savedReport.generatedAt.getTime() ===
      originalGeneratedAt.getTime();

    console.log('\n========== TEST RESULTS ==========');
    console.log('Groq analysis returned:', !!report);
    console.log('Report found in MongoDB:', !!savedReport);
    console.log('Existing report preserved:', reportUnchanged);
    console.log('Week:', savedReport.weekStart, 'to', savedReport.weekEnd);
    console.log('Score:', savedReport.score);
    console.log('Model:', savedReport.modelName);

    if (!reportUnchanged) {
      throw new Error('Existing report was modified!');
    }

    console.log('\nTEST PASSED');

  } catch (error) {
    console.error('\nTEST FAILED:', error.message);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
    console.log('\nMongoDB disconnected.');
  }
}

testWeeklyAiAnalysis();
