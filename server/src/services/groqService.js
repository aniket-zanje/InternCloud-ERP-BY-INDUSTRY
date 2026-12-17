
const Groq = require('groq-sdk');

const generateAIAnalysis = async (metrics) => {
  try {
    if (!process.env.GROQ_API_KEY) {
      throw new Error('GROQ_API_KEY is not configured');
    }

    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    const completion = await groq.chat.completions.create({
      model: 'openai/gpt-oss-120b',

      messages: [
        {
          role: 'system',
          content: `
You are a professional internship performance analyst.

Analyze weekly intern performance using ONLY the supplied metrics.

STRICT RULES:
1. Never invent scores, facts, activities, or achievements.
2. Never calculate or modify the backend performance score.
3. Do not assume missing metrics are zero.
4. Distinguish unavailable data from poor performance.
5. Identify strengths only when actual positive evidence exists.
6. Zero submissions must NEVER be described as a strength.
7. Zero rejected submissions, revisions, or pending reviews
   must NOT be described as strengths when there is no submission data.
8. Do not claim perfect performance based only on missing activity.
9. Identify weaknesses constructively using actual metrics.
10. Give practical and actionable suggestions.
11. If no strengths are supported by the data, return an empty strengths array.
12. Never mention internal field names such as evaluationScore.
13. Use professional, clear language suitable for an intern.
14. Never expose internal database field names or variable names.
15. Never mention evaluationCount or similar technical field names.
16. Do not mention feedback because feedback data is not supplied.
17. Say "No evaluation records were available for this week" when evaluation data is unavailable.
18. Do not describe unavailable data as a weakness or failure by the intern.

Return ONLY valid JSON with exactly these fields:
{
  "strengths": [],
  "weaknesses": [],
  "suggestions": [],
  "summary": ""
}
          `
        },
        {
          role: 'user',
          content: JSON.stringify(metrics),
        },
      ],

      temperature: 0.3,
      response_format: { type: 'json_object' },
    });

    return JSON.parse(completion.choices[0].message.content);

  } catch (error) {
    console.error('Groq AI Error:', error.message);
    throw new Error('Unable to generate AI performance analysis');
  }
};

const generateInternTask = async ({ domain, mode }) => {
  if (!process.env.GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY is not configured');
  }

  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

  const difficulty = {
    EASY: 'beginner level, 1–2 hours of work, small focused deliverable',
    MEDIUM: 'intermediate level, 3–6 hours of work, a complete small feature',
    HARD: 'advanced level, 1–2 days of work, a substantial feature with edge cases',
  }[mode] || 'intermediate level';

  const completion = await groq.chat.completions.create({
    model: 'openai/gpt-oss-120b',
    messages: [
      {
        role: 'system',
        content: `You are an internship task designer. Generate ONE practical, self-contained task for an intern in the given domain at the given difficulty. Return ONLY valid JSON with exactly these fields: { "title": string, "description": string, "priority": "LOW"|"MEDIUM"|"HIGH"|"URGENT" }. The title must be short and action-oriented (max 120 chars). The description must explain the expected work, key requirements, and what to submit. Do not include code fences or extra text.`,
      },
      {
        role: 'user',
        content: `Domain: ${domain}\nDifficulty: ${mode} (${difficulty})`,
      },
    ],
    temperature: 0.6,
    response_format: { type: 'json_object' },
  });

  return JSON.parse(completion.choices[0].message.content);
};

module.exports = { generateAIAnalysis, generateInternTask };