
require('dotenv').config();

const mongoose = require('mongoose');
const Intern = require('./src/models/Intern');
const { calculateWeeklyMetrics } = require('./src/services/weeklyMetricsService');

async function testWeeklyMetrics() {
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

    const result = await calculateWeeklyMetrics(intern);

    console.log('\nWeekly Metrics:');
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('Test failed:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

testWeeklyMetrics();
