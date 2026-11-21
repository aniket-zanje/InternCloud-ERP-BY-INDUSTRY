
const cron = require('node-cron');
const { randomUUID } = require('crypto');

const SchedulerLock = require('../models/SchedulerLock');

const {
  recoverMissingWeeklyReports
} = require('./weeklyReportRecoveryService');

const TIMEZONE = 'Asia/Kolkata';

// Every Monday at 12:05 AM IST
const CRON_EXPRESSION = '5 0 * * 1';

const LOCK_ID = 'weekly-ai-report-generation';
const LOCK_DURATION_MS = 60 * 60 * 1000;
const LOCK_RENEW_INTERVAL_MS = 10 * 60 * 1000;

const INSTANCE_ID = randomUUID();

let schedulerStarted = false;
let schedulerRunning = false;

// Atomically acquire the MongoDB distributed lock.
async function acquireSchedulerLock() {
  const now = new Date();

  const lockedUntil = new Date(
    now.getTime() + LOCK_DURATION_MS
  );

  try {
    const lock = await SchedulerLock.findOneAndUpdate(
      {
        _id: LOCK_ID,
        lockedUntil: { $lte: now }
      },
      {
        $set: {
          ownerId: INSTANCE_ID,
          lockedUntil
        }
      },
      {
        returnDocument: 'after'
      }
    );

    if (lock) return true;

    try {
      await SchedulerLock.create({
        _id: LOCK_ID,
        ownerId: INSTANCE_ID,
        lockedUntil
      });

      return true;
    } catch (error) {
      if (error.code === 11000) return false;
      throw error;
    }
  } catch (error) {
    console.error(
      'Unable to acquire scheduler lock:',
      error.message
    );

    throw error;
  }
}

// Renew the lock while this instance owns it.
async function renewSchedulerLock() {
  const now = new Date();

  const result = await SchedulerLock.updateOne(
    {
      _id: LOCK_ID,
      ownerId: INSTANCE_ID,
      lockedUntil: { $gt: now }
    },
    {
      $set: {
        lockedUntil: new Date(
          now.getTime() + LOCK_DURATION_MS
        )
      }
    }
  );

  return result.matchedCount === 1;
}

// Maintain the distributed lock during recovery.
function startLockHeartbeat() {
  let stopped = false;
  let lockLost = false;
  let timer = null;
  let renewalPromise = null;

  async function renew() {
    if (stopped || lockLost) return;

    renewalPromise = (async () => {
      try {
        const renewed = await renewSchedulerLock();

        if (!renewed) {
          lockLost = true;

          console.error(
            'Scheduler lock lost. No further recovery work should start.'
          );

          return;
        }

        console.log(
          'Scheduler lock renewed successfully.'
        );
      } catch (error) {
        lockLost = true;

        console.error(
          'Scheduler lock renewal failed:',
          error.message
        );
      }
    })();

    await renewalPromise;
    renewalPromise = null;

    if (!stopped && !lockLost) {
      timer = setTimeout(
        renew,
        LOCK_RENEW_INTERVAL_MS
      );

      if (timer.unref) timer.unref();
    }
  }

  timer = setTimeout(
    renew,
    LOCK_RENEW_INTERVAL_MS
  );

  if (timer.unref) timer.unref();

  return {
    isLockLost: () => lockLost,

    stop: async () => {
      stopped = true;

      if (timer) clearTimeout(timer);

      if (renewalPromise) {
        await renewalPromise;
      }
    }
  };
}

// Release only the lock owned by this instance.
async function releaseSchedulerLock() {
  await SchedulerLock.deleteOne({
    _id: LOCK_ID,
    ownerId: INSTANCE_ID
  });
}

// Run recovery under the distributed lock.
async function runWeeklyAIScheduler() {
  if (schedulerRunning) {
    console.log(
      'Scheduler already running in this instance. Skipping.'
    );

    return;
  }

  schedulerRunning = true;

  let lockAcquired = false;
  let heartbeat = null;

  try {
    lockAcquired = await acquireSchedulerLock();

    if (!lockAcquired) {
      console.log(
        'Another backend instance owns the scheduler lock. Skipping.'
      );

      return;
    }

    heartbeat = startLockHeartbeat();

    console.log('\n====================================');
    console.log('Starting weekly AI report recovery');
    console.log('====================================\n');

    if (heartbeat.isLockLost()) {
      console.error('Lock lost. Recovery cancelled.');
      return;
    }

    const result = await recoverMissingWeeklyReports();

    console.log('\n====================================');
    console.log('Weekly AI recovery completed');
    console.log(`Generated: ${result.generated}`);
    console.log(`Skipped: ${result.skipped}`);
    console.log(`Failed: ${result.failed}`);
    console.log('====================================\n');

  } catch (error) {
    console.error(
      'Weekly AI recovery failed:',
      error.message
    );
  } finally {
    if (heartbeat) {
      await heartbeat.stop();
    }

    if (lockAcquired) {
      try {
        await releaseSchedulerLock();

        console.log('Scheduler lock released.');
      } catch (error) {
        console.error(
          'Failed to release scheduler lock:',
          error.message
        );
      }
    }

    schedulerRunning = false;
  }
}

// Check for missing reports whenever the backend starts.
async function recoverMissedWeeklyRun() {
  console.log(
    'Checking for missing completed weekly AI reports...'
  );

  await runWeeklyAIScheduler();
}

// Register the Monday schedule.
function startWeeklyAIScheduler() {
  if (schedulerStarted) {
    console.log(
      'Weekly AI scheduler is already registered.'
    );

    return;
  }

  if (!cron.validate(CRON_EXPRESSION)) {
    throw new Error(
      'Invalid weekly AI scheduler expression'
    );
  }

  cron.schedule(
    CRON_EXPRESSION,
    async () => {
      console.log(
        'Monday 12:05 AM IST schedule triggered.'
      );

      await runWeeklyAIScheduler();
    },
    {
      timezone: TIMEZONE
    }
  );

  schedulerStarted = true;

  console.log('Weekly AI scheduler registered.');

  console.log(
    'Schedule: Every Monday at 12:05 AM IST'
  );

  // Startup recovery runs whenever the backend starts.
  recoverMissedWeeklyRun().catch((error) => {
    console.error(
      'Startup recovery failed:',
      error.message
    );
  });
}

module.exports = {
  startWeeklyAIScheduler,
  runWeeklyAIScheduler,
  recoverMissedWeeklyRun
};