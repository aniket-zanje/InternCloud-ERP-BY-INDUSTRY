
require('dotenv').config();
const { generateAIAnalysis } = require('./src/services/groqService');

async function testGroq() {
  try {
    const result = await generateAIAnalysis({
      tasksCompleted: 5,
      totalTasks: 7,
      attendancePercentage: 92,
      weeklyProgress: 85,
      submissionsOnTime: 4,
      submissionsLate: 1
    });

    console.log('✅ Groq API Connected Successfully!');
    console.log('AI Analysis:');
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('❌ Groq Test Failed:', error.message);
  }
}

testGroq();
