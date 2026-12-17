
require('dotenv').config();

const mongoose = require('mongoose');

const Intern = require('./src/models/Intern');
const AiInsight = require('./src/models/AiInsight');

const {
  generateWeeklyReport
} = require('./src/services/weeklyAiAnalysisService');

const TEST_DB_NAME = 'weekly_ai_isolated_test';

async function testNewReportInsertion() {
  try {
    // 1. Connect to the real database only to read an intern template.
    await mongoose.connect(process.env.MONGO_URI);

    console.log('Connected to source database.');

    const sourceIntern = await Intern.findOne({
      internshipStatus: 'ACTIVE'
    }).lean();

    if (!sourceIntern) {
      throw new Error('No active intern found.');
    }

    // 2. Switch to a separate test database.
    await mongoose.disconnect();

    await mongoose.connect(process.env.MONGO_URI, {
      dbName: TEST_DB_NAME
    });

    console.log(`Connected to isolated database: ${TEST_DB_NAME}`);

    // 3. Copy the intern into the isolated database.
    const testIntern = await Intern.create(sourceIntern);

    console.log('Test intern created.');

    // 4. Use a completed week that has no report in this test database.
    const referenceDate = new Date(
      '2026-11-16T00:00:00+05:30'
    );

    const weekStart = '2026-11-09';

    const beforeCount = await AiInsight.countDocuments({
      organizationId: testIntern.organizationId,
      internId: testIntern._id,
      weekStart
    });

    if (beforeCount !== 0) {
      throw new Error('Test report already exists. Use a fresh test database.');
    }

    // 5. Generate and insert the new report.
    console.log('\nCalling Groq and generating a new report...');

    const report = await generateWeeklyReport(
      testIntern,
      referenceDate
    );

    if (!report) {
      throw new Error('Report generation returned no report.');
    }

    // 6. Verify the report was actually inserted.
    const savedReport = await AiInsight.findOne({
      organizationId: testIntern.organizationId,
      internId: testIntern._id,
      weekStart
    });

    if (!savedReport) {
      throw new Error('New report was not found in MongoDB.');
    }

    const afterCount = await AiInsight.countDocuments({
      organizationId: testIntern.organizationId,
      internId: testIntern._id,
      weekStart
    });

    console.log('\n========== INSERTION TEST RESULTS ==========');
    console.log('Groq analysis completed:', !!report);
    console.log('New report inserted:', !!savedReport);
    console.log('Report count:', afterCount);
    console.log('Week:', savedReport.weekStart, 'to', savedReport.weekEnd);
    console.log('Score:', savedReport.score ?? 'Not available');
    console.log('Model:', savedReport.modelName);

    if (afterCount !== 1) {
      throw new Error('Expected exactly one report in the test database.');
    }

    console.log('\nNEW REPORT INSERTION TEST PASSED');

  } catch (error) {
    console.error('\nTEST FAILED:', error.message);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
    console.log('\nMongoDB disconnected.');
  }
}

testNewReportInsertion();
