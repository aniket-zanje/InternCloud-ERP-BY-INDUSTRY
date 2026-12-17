require('dotenv').config();

const mongoose = require('mongoose');
const Intern = require('./src/models/Intern');

async function updateInternshipDate() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const result = await Intern.updateOne(
      { _id: '6b017c90d9f9de209bb6fc43' },
      {
        $set: {
          startDate: new Date('2026-11-16T00:00:00.000Z')
        }
      }
    );

    console.log('Update result:', result);

    const intern = await Intern.findById('6b017c90d9f9de209bb6fc43');
    console.log('New start date:', intern.startDate);

  } catch (error) {
    console.error(error);
  } finally {
    await mongoose.disconnect();
  }
}

updateInternshipDate();
