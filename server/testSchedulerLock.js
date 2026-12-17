
require('dotenv').config();

const mongoose = require('mongoose');
const { randomUUID } = require('crypto');

const SchedulerLock = require('./src/models/SchedulerLock');

const LOCK_ID = 'weekly-ai-report-generation';

async function testSchedulerLock() {
  const owner1 = randomUUID();
  const owner2 = randomUUID();

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected.');

    // Remove any old test lock before testing.
    await SchedulerLock.deleteOne({ _id: LOCK_ID });

    const now = new Date();
    const lockedUntil = new Date(now.getTime() + 60000);

    // Instance 1 acquires the lock.
    await SchedulerLock.create({
      _id: LOCK_ID,
      ownerId: owner1,
      lockedUntil
    });

    console.log('Instance 1 acquired the lock.');

    // Instance 2 attempts to acquire the same lock.
    const secondAttempt = await SchedulerLock.findOneAndUpdate(
      {
        _id: LOCK_ID,
        lockedUntil: { $lte: new Date() }
      },
      {
        $set: {
          ownerId: owner2,
          lockedUntil: new Date(Date.now() + 60000)
        }
      },
      { new: true }
    );

    console.log(
      secondAttempt
        ? 'ERROR: Instance 2 acquired the lock.'
        : 'SUCCESS: Instance 2 was blocked.'
    );

    // Instance 1 releases its lock.
    await SchedulerLock.deleteOne({
      _id: LOCK_ID,
      ownerId: owner1
    });

    console.log('Instance 1 released the lock.');

    // Instance 2 should now be able to acquire it.
    await SchedulerLock.create({
      _id: LOCK_ID,
      ownerId: owner2,
      lockedUntil: new Date(Date.now() + 60000)
    });

    console.log('SUCCESS: Instance 2 acquired the released lock.');

  } catch (error) {
    console.error('Lock test failed:', error.message);
    process.exitCode = 1;
  } finally {
    await SchedulerLock.deleteOne({ _id: LOCK_ID }).catch(() => {});
    await mongoose.disconnect();
  }
}

testSchedulerLock();
