
const AiInsight = require('../models/AiInsight');

const {
  calculateWeeklyMetrics
} = require('./weeklyMetricsService');

const {
  generateAIAnalysis
} = require('./groqService');

const MODEL_NAME = 'openai/gpt-oss-120b';

async function generateWeeklyReport(intern, referenceDate = new Date()) {
  if (!intern || !intern._id || !intern.organizationId) {
    throw new Error('Valid intern details are required');
  }

  // 1. Calculate actual weekly performance from MongoDB.
  const weeklyData = await calculateWeeklyMetrics(
    intern,
    referenceDate
  );

  const {
    weekStart,
    weekEnd,
    score,
    level,
    metrics
  } = weeklyData;

  // 2. Send anonymized performance data to Groq.
  const aiInput = {
    reportingPeriod: {
      start: weekStart,
      end: weekEnd
    },

    performanceScore: score,
    performanceLevel: level,
    metrics,

    instructions: [
      'You are an internship performance analyst.',
      'The performance score is calculated by the backend.',
      'Do not calculate, modify, or invent numerical scores.',
      'Do not assume missing metrics are zero.',
      'Use only the supplied metrics.',
      'If data is unavailable, clearly mention it.',
      'Identify strengths using actual performance data.',
      'Identify weaknesses constructively.',
      'Give practical and actionable suggestions.',
      'Return only valid JSON with strengths, weaknesses, suggestions and summary.'
    ]
  };

  // 3. Generate AI narrative analysis.
  const analysis = await generateAIAnalysis(aiInput);

  // 4. Validate the Groq response.
  if (
    !analysis ||
    !Array.isArray(analysis.strengths) ||
    !Array.isArray(analysis.weaknesses) ||
    !Array.isArray(analysis.suggestions) ||
    typeof analysis.summary !== 'string' ||
    !analysis.summary.trim()
  ) {
    throw new Error(
      'Groq returned an invalid analysis format'
    );
  }

  const narrativeArrays = [
    analysis.strengths,
    analysis.weaknesses,
    analysis.suggestions
  ];

  for (const items of narrativeArrays) {
    if (
      !items.every(
        (item) =>
          typeof item === 'string' &&
          item.trim().length > 0
      )
    ) {
      throw new Error(
        'Groq returned invalid narrative items'
      );
    }
  }

  // 5. Prepare the report.
  const reportData = {
    organizationId: intern.organizationId,
    internId: intern._id,

    weekStart,
    weekEnd,

    generatedAt: new Date(),
    modelName: MODEL_NAME,

    ...(score !== null
      ? { score, level }
      : {}),

    metricsSnapshot: {
      ...(metrics.evaluationScore !== null
        ? {
            evaluationScore: metrics.evaluationScore
          }
        : {}),

      ...(metrics.taskCompletionPercent !== null
        ? {
            taskCompletionPercent:
              metrics.taskCompletionPercent
          }
        : {}),

      ...(metrics.attendance.percentage !== null
        ? {
            attendancePercent:
              metrics.attendance.percentage
          }
        : {}),

      ...(metrics.onTimeSubmissionPercent !== null
        ? {
            onTimeSubmissionPercent:
              metrics.onTimeSubmissionPercent
          }
        : {})
    },

    strengths: analysis.strengths,
    improvementAreas: analysis.weaknesses,
    suggestions: analysis.suggestions,
    summary: analysis.summary.trim(),

    rawResponse: analysis
  };

  // 6. Save one report per intern per week.
  const filter = {
    organizationId: intern.organizationId,
    internId: intern._id,
    weekStart
  };

  try {
    const report = await AiInsight.findOneAndUpdate(
      filter,
      {
        // Insert only when no report exists.
        // Never overwrite an existing weekly report.
        $setOnInsert: reportData
      },
      {
        returnDocument: 'after',
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    return report;

  } catch (error) {
    // If another process inserted this report first,
    // return the existing report without overwriting it.
    if (error.code === 11000) {
      const existingReport = await AiInsight.findOne(filter);

      if (existingReport) {
        console.log(
          `Weekly report already exists for ${weekStart}. Returning existing report.`
        );

        return existingReport;
      }
    }

    throw error;
  }
}

module.exports = {
  generateWeeklyReport
};
