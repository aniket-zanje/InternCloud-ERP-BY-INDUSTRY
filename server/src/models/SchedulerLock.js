
const mongoose = require('mongoose');

const schedulerLockSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true
    },

    ownerId: {
      type: String,
      required: true
    },

    lockedUntil: {
      type: Date,
      required: true
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

module.exports =
  mongoose.models.SchedulerLock ||
  mongoose.model('SchedulerLock', schedulerLockSchema);
