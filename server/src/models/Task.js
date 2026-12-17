const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    internId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Intern",
      required: true,
      index: true,
    },
    mentorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    openingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InternshipOpening",
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    taskCode: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    priority: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "URGENT"],
      default: "MEDIUM",
    },
    frequency: {
      type: String,
      enum: ["ONCE", "DAILY", "WEEKLY"],
      default: "ONCE",
    },
    assignedDate: {
      type: Date,
      required: true,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: [
        "ASSIGNED",
        "IN_PROGRESS",
        "SUBMITTED",
        "COMPLETED",
        "EXPIRED",
        "OVERDUE",
      ],
      default: "ASSIGNED",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Task || mongoose.model("Task", taskSchema);