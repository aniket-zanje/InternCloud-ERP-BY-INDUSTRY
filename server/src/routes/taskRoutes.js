const express = require("express");
const router = express.Router();

const {
  assignTask,
  assignTaskWithAI,
  assignTaskWithAIAll,
  getMyTasks,
  getMentorTasks,
  getTaskById,
  updateTaskStatus
} = require("../controllers/taskController");

const { protect } = require("../middleware/authMiddleware");

router.use(protect);

// Mentor routes
router.post("/", assignTask);
router.post("/ai-assign", assignTaskWithAI);
router.post("/ai-assign-all", assignTaskWithAIAll);
router.get("/mentor", getMentorTasks);

// Candidate routes
router.get("/my", getMyTasks);

// Common routes
router.get("/:id", getTaskById);
router.patch("/:id/status", updateTaskStatus);

module.exports = router;