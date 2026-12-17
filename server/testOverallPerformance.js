
const readline = require('readline');
const path = require('path');
const fs = require('fs');

// Load server environment variables
require('dotenv').config({
  path: path.join(__dirname, '.env'),
});

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function ask(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

async function main() {
  console.log('\n======================================');
  console.log(' AI OVERALL PERFORMANCE VERIFICATION');
  console.log('======================================\n');

  const email = await ask('Enter intern email: ');
  const password = await ask('Enter intern password: ');
  const organizationCode = await ask(
    'Enter organization code (press Enter if not required): '
  );

  rl.close();

  const baseURL =
    process.env.TEST_API_URL ||
    'http://localhost:5000';

  console.log('\nConnecting to:', baseURL);

  try {
    // Step 1: Login
    const loginResponse = await fetch(
      `${baseURL}/api/auth/login`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
          organizationCode: organizationCode.trim(),
        }),
      }
    );

    const loginData = await loginResponse.json();

    if (!loginResponse.ok) {
      throw new Error(
        loginData.message || 'Login failed'
      );
    }

    const token = loginData.token;

    if (!token) {
      throw new Error('JWT token was not returned.');
    }

    console.log('\nLogin successful.');
    console.log('Authenticated role:', loginData.user?.role);

    if (loginData.user?.role !== 'INTERN') {
      throw new Error(
        'Please use an intern account for this test.'
      );
    }

    // Step 2: Fetch AI performance
    const scoreResponse = await fetch(
      `${baseURL}/api/intern/ai-score`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await scoreResponse.json();

    if (!scoreResponse.ok) {
      throw new Error(
        data.message || 'Could not fetch AI performance.'
      );
    }

    const weekly = data.growth;
    const cumulative = data.cumulativeGrowth;
    const actualOverall = data.currentOverallPerformance;

    if (
      !Array.isArray(weekly) ||
      !Array.isArray(cumulative)
    ) {
      throw new Error(
        'API response is missing growth or cumulativeGrowth.'
      );
    }

    if (weekly.length !== cumulative.length) {
      throw new Error(
        'Weekly and cumulative arrays have different lengths.'
      );
    }

    if (
      !weekly.every(
        (score) =>
          typeof score === 'number' &&
          Number.isFinite(score)
      )
    ) {
      throw new Error('Invalid weekly score found.');
    }

    // Step 3: Independently calculate expected values
    let sum = 0;

    const results = weekly.map((score, index) => {
      sum += score;

      const expected = Number(
        (sum / (index + 1)).toFixed(2)
      );

      const actual = cumulative[index];

      return {
        week: index + 1,
        weeklyScore: score,
        expectedCumulative: expected,
        apiCumulative: actual,
        status:
          Math.abs(expected - actual) <= 0.011
            ? 'PASS'
            : 'FAIL',
      };
    });

    const expectedOverall = weekly.length
      ? Number(
          (
            weekly.reduce(
              (total, score) => total + score,
              0
            ) / weekly.length
          ).toFixed(2)
        )
      : null;

    const overallPass =
      expectedOverall === null
        ? actualOverall === null
        : typeof actualOverall === 'number' &&
          Math.abs(expectedOverall - actualOverall) <= 0.011;

    // Step 4: Print report
    console.log('\n========== WEEKLY PERFORMANCE ==========\n');

    console.table(results);

    console.log('\n========== OVERALL PERFORMANCE ==========\n');

    console.log(
      'Total weekly records:',
      weekly.length
    );

    console.log(
      'Expected overall performance:',
      expectedOverall
    );

    console.log(
      'API overall performance:',
      actualOverall
    );

    console.log(
      '\nCumulative history:',
      results.every((r) => r.status === 'PASS')
        ? 'PASS'
        : 'FAIL'
    );

    console.log(
      'Overall performance:',
      overallPass ? 'PASS' : 'FAIL'
    );

    if (
      results.every((r) => r.status === 'PASS') &&
      overallPass
    ) {
      console.log(
        '\nFINAL RESULT: PASS'
      );
      console.log(
        'Overall performance is correctly calculated from the weekly scores.'
      );
    } else {
      console.log(
        '\nFINAL RESULT: FAIL'
      );
      console.log(
        'The API values do not match the independently calculated values.'
      );
      process.exitCode = 1;
    }

    console.log(
      '\nNote: This test verifies the calculation using API weekly scores. It does not independently validate the original AI-generated weekly scores.'
    );

  } catch (error) {
    console.error('\nTEST ERROR:', error.message);
    process.exitCode = 1;
  }
}

main();
