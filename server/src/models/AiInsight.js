
const mongoose = require('mongoose');

const aiInsightSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },

  internId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Intern',
    required: true,
    index: true
  },

  // Weekly report period (IST date keys: YYYY-MM-DD)
  weekStart: {
    type: String,
    required: true
  },

  weekEnd: {
    type: String,
    required: true
  },

  generatedAt: {
    type: Date,
    default: Date.now
  },

  modelName: {
    type: String,
    trim: true
  },

  // Scores calculated by the backend, not by AI
  score: {
    type: Number,
    min: 0,
    max: 100
  },

  level: {
    type: String,
    trim: true
  },

  metricsSnapshot: {
    evaluationScore: { type: Number, min: 0, max: 100 },
    taskCompletionPercent: { type: Number, min: 0, max: 100 },
    attendancePercent: { type: Number, min: 0, max: 100 },
    onTimeSubmissionPercent: { type: Number, min: 0, max: 100 }
  },

  strengths: [{
    type: String,
    trim: true
  }],

  improvementAreas: [{
    type: String,
    trim: true
  }],

  suggestions: [{
    type: String,
    trim: true
  }],

  summary: {
    type: String,
    trim: true
  },

  rawResponse: {
    type: mongoose.Schema.Types.Mixed
  }

}, { timestamps: true });

// One report per intern per organization per week
aiInsightSchema.index(
  { organizationId: 1, internId: 1, weekStart: 1 },
  { unique: true }
);

// Retrieve reports in chronological order
aiInsightSchema.index({ internId: 1, generatedAt: -1 });

module.exports =
  mongoose.models.AiInsight ||
  mongoose.model('AiInsight', aiInsightSchema);
