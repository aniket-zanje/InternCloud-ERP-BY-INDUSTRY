
require('dotenv').config();

const mongoose = require('mongoose');

const {
  runWeeklyAIScheduler
} = require('./src/services/weeklyScheduler');

async function testScheduler() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log('MongoDB connected');
    console.log('Starting manual weekly scheduler test...');

    await runWeeklyAIScheduler();

    console.log('Manual scheduler test completed');
  } catch (error) {
    console.error('Scheduler test failed:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

testScheduler();
