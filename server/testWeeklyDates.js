
require('dotenv').config();

// Prevent Groq SDK from failing during this date-only test.
// No Groq API request will be made.
process.env.GROQ_API_KEY =
  process.env.GROQ_API_KEY || 'date-test-placeholder';

const {
  getLastCompletedWeek
} = require('./src/services/weeklyMetricsService');

const {
  getCompletedWeeks
} = require('./src/services/weeklyReportRecoveryService');

const testDates = [
  '2026-11-22T12:00:00+05:30', // Sunday
  '2026-11-23T12:00:00+05:30', // Monday
  '2026-11-24T12:00:00+05:30', // Tuesday
  '2026-11-28T12:00:00+05:30'  // Saturday
];

console.log('\n========== WEEKLY DATE CALCULATION TEST ==========\n');

for (const date of testDates) {
  const result = getLastCompletedWeek(new Date(date));

  console.log(
    `${date.slice(0, 10)} => ${result.weekStart} to ${result.weekEnd}`
  );
}

console.log('\n========== COMPLETED WEEKS FOR RECOVERY ==========\n');

const weeks = getCompletedWeeks(
  new Date('2026-09-01T12:00:00+05:30')
);

if (weeks.length > 0) {
  console.log('Total completed weeks:', weeks.length);
  console.log('First week:', weeks[0]);
  console.log('Latest week:', weeks[weeks.length - 1]);
} else {
  console.log('No completed weeks found.');
}

console.log('\n========== TEST COMPLETED ==========\n');
