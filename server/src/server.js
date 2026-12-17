
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

// 1. Load environment variables
dotenv.config();

// 2. Import all 20 Mongoose models
require('./models/Organization');
require('./models/User');
require('./models/InternshipOpening');
require('./models/Application');
require('./models/Intern');
require('./models/Task');
require('./models/TaskSubmission');
require('./models/Attendance');
require('./models/Evaluation');
require('./models/Announcement');
require('./models/AnnouncementRead');
require('./models/Stipend');
require('./models/Feedback');
require('./models/AiInsight');
require('./models/SchedulerLock');
require('./models/VirtualId');
require('./models/Certification');
require('./models/DomainCertification');
require('./models/InternCertificationProgress');
require('./models/Notification');
require('./models/AuditLog');
require('./models/PlatformSetting');

const { UPLOAD_ROOT } = require('./middleware/upload');

const {
  notFound,
  errorHandler
} = require('./middleware/errorHandler');

// 3. Import weekly AI scheduler
const {
  startWeeklyAIScheduler
} = require('./services/weeklyScheduler');

// 4. Initialize Express application
const app = express();

// 5. Configure CORS
const allowedOrigins = (
  process.env.CLIENT_URL || 'http://localhost:5173'
)
  .split(',')
  .map((origin) => origin.trim());

app.use(cors({ origin: allowedOrigins }));

// 6. Configure body parsing
app.use(express.json());

<<<<<<< Updated upstream
<<<<<<< HEAD
<<<<<<< HEAD
=======
>>>>>>> Stashed changes
// 7. Serve uploaded files
app.use('/uploads', express.static(UPLOAD_ROOT));

// 8. Default route
// 6. Task Routes
const taskRoutes = require('./routes/taskRoutes');
app.use('/api/tasks', taskRoutes);

// 7. Submission Routes
const submissionRoutes = require('./routes/submissionRoutes');
app.use('/api/submissions', submissionRoutes);

// 8. Attendance Routes
const attendanceRoutes = require('./routes/attendanceRoutes');
app.use('/api/attendance', attendanceRoutes);

// 9. Serve Uploaded Files
app.use('/uploads', express.static(UPLOAD_ROOT));

// 10. Default Route
<<<<<<< Updated upstream
>>>>>>> feature/ankita-mentorship-execution
=======
// 6. Task Routes
const taskRoutes = require('./routes/taskRoutes');
app.use('/api/tasks', taskRoutes);

// 7. Submission Routes
const submissionRoutes = require('./routes/submissionRoutes');
app.use('/api/submissions', submissionRoutes);

// 8. Attendance Routes
const attendanceRoutes = require('./routes/attendanceRoutes');
app.use('/api/attendance', attendanceRoutes);

// 9. Serve Uploaded Files
app.use('/uploads', express.static(UPLOAD_ROOT));

// 10. Default Route
>>>>>>> feature/ankita-mentorship-execution
=======
>>>>>>> Stashed changes
app.get('/', (req, res) => {
    res.send('InternCloud API is running...');
});

// 9. Register API routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/intern', require('./routes/internRoutes'));
app.use('/api/mentor', require('./routes/mentorRoutes'));
app.use('/api/public', require('./routes/publicRoutes'));

// 10. Error handling (must be last)
app.use(notFound);
app.use(errorHandler);

// 11. Start server after successful MongoDB connection
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect MongoDB first
    await connectDB();

    console.log('MongoDB connected successfully');

    // Register weekly AI scheduler after DB connection
    startWeeklyAIScheduler();

    // Start Express server
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });

  } catch (error) {
    console.error('❌ Server startup failed:', error.message);
    process.exit(1);
  }
};

startServer();
