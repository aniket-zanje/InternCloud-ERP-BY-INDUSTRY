const mongoose = require('mongoose');

<<<<<<< HEAD
const attendanceSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Organization ID is required']
    },

    internId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Intern',
      required: [true, 'Intern ID is required']
    },

    mentorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    attendanceDate: {
      type: Date,
      required: [true, 'Attendance date is required']
    },

    status: {
      type: String,
      enum: ['PRESENT', 'ABSENT', 'HALF_DAY', 'LEAVE'],
      required: [true, 'Status is required']
    },

    checkIn: {
      type: Date,
      default: null
    },

    checkOut: {
      type: Date,
      default: null,
      validate: {
        validator: function (value) {
          if (!value || !this.checkIn) return true;
          return value > this.checkIn;
        },
        message: 'Check-out time must be after check-in time'
      }
    },

    workingHours: {
      type: Number,
      min: [0, 'Working hours cannot be negative'],
      default: 0
    },

    remarks: {
      type: String,
      trim: true,
      default: ''
    },

    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Marked by user is required']
    }
  },
  {
    timestamps: true
  }
);


// One attendance record per intern per organization per date
attendanceSchema.index(
  {
    organizationId: 1,
    internId: 1,
    attendanceDate: 1
  },
  {
    unique: true
  }
);
=======
const attendanceSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  internId: { type: mongoose.Schema.Types.ObjectId, ref: 'Intern', required: true, index: true },
  mentorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  attendanceDate: { type: Date, required: true },
  status: { type: String, enum: ['PRESENT', 'ABSENT', 'LEAVE', 'HALF_DAY'], required: true },
  checkIn: { type: Date },
  checkOut: { type: Date },
  workingHours: { type: Number, min: 0, max: 24 },
  remarks: { type: String, trim: true }
}, { timestamps: true });

attendanceSchema.index({ organizationId: 1, internId: 1, attendanceDate: 1 }, { unique: true });
>>>>>>> 364ae56b5cf75fdb81ebba0232e02746d9bed68f

module.exports = mongoose.models.Attendance || mongoose.model('Attendance', attendanceSchema);
