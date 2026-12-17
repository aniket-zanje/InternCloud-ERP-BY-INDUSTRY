const mongoose = require("mongoose");
const Task = require("../models/Task");
const Intern = require("../models/Intern");
const { generateInternTask } = require('../services/groqService');

// Get logged-in user's ID
const getUserId = (req) => req.user?.id || req.user?._id;

// Get logged-in user's organization
const getOrganizationId = (req) =>
  req.user?.organizationId?._id || req.user?.organizationId;

// Generate a unique task code if not supplied
const generateTaskCode = (prefix = "TASK") =>
  `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

// Retry wrapper for Groq calls (handles 429 rate limits)
const generateInternTaskWithRetry = async (payload, attempts = 4, delayMs = 20000) => {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      return await generateInternTask(payload);
    } catch (err) {
      lastErr = err;
      const msg = String(err.message || "").toLowerCase();
      const isRate = msg.includes("429") || msg.includes("rate");
      if (isRate && i < attempts - 1) {
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
};


// =====================================================
// 1. MENTOR: ASSIGN TASK TO INTERN
// =====================================================

exports.assignTask = async (req, res) => {
  try {
    const mentorId = getUserId(req);
    const organizationId = getOrganizationId(req);

    if (!mentorId || !organizationId) {
      return res.status(401).json({
        success: false,
        message: "Authentication information is missing."
      });
    }

    if (req.user.role !== "MENTOR") {
      return res.status(403).json({
        success: false,
        message: "Only mentors can assign tasks."
      });
    }

    const {
      internId,
      title,
      taskCode,
      description,
      priority,
      frequency,
      assignedDate,
      dueDate
    } = req.body;

    if (
      !internId ||
      typeof title !== "string" ||
      !title.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      !assignedDate ||
      !dueDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Intern, valid title, description, assigned date and due date are required."
      });
    }

    if (!mongoose.isValidObjectId(internId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid intern ID."
      });
    }

    const intern = await Intern.findOne({
      _id: internId,
      organizationId,
      mentorId,
      internshipStatus: "ACTIVE"
    });

    if (!intern) {
      return res.status(404).json({
        success: false,
        message: "Active intern assigned to you was not found."
      });
    }

    const assigned = new Date(assignedDate);
    const due = new Date(dueDate);

    if (
      Number.isNaN(assigned.getTime()) ||
      Number.isNaN(due.getTime()) ||
      due < assigned
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid dates. Due date cannot precede assigned date."
      });
    }

    const task = await Task.create({
      organizationId,
      internId,
      mentorId,
      openingId: intern.openingId,
      title: title.trim(),
      taskCode: taskCode?.trim() || generateTaskCode("TASK"),
      description: description.trim(),
      priority: priority || "MEDIUM",
      frequency: frequency || "ONCE",
      assignedDate: assigned,
      dueDate: due,
      status: "ASSIGNED"
    });

    return res.status(201).json({
      success: true,
      message: "Task assigned successfully.",
      task
    });

  } catch (error) {
    console.error("Assign Task Error:", error);

    return res.status(500).json({
      success: false,
      message: error.code === 11000
        ? "This task code already exists in your organization."
        : "Unable to assign task.",
      error: error.message,
      duplicateKey: error.keyValue
    });
  }
};


// =====================================================
// 2. CANDIDATE: VIEW MY ASSIGNED TASKS
// =====================================================

exports.getMyTasks = async (req, res) => {
  try {
    const userId = getUserId(req);
    const organizationId = getOrganizationId(req);

    if (!userId || !organizationId) {
      return res.status(401).json({
        success: false,
        message: "Authentication information is missing."
      });
    }

    if (req.user.role !== "CANDIDATE") {
      return res.status(403).json({
        success: false,
        message: "Only candidates can access this endpoint."
      });
    }

    const intern = await Intern.findOne({ userId, organizationId });

    if (!intern) {
      return res.status(404).json({
        success: false,
        message: "Your internship record was not found."
      });
    }

    const tasks = await Task.find({
      internId: intern._id,
      organizationId
    })
      .populate("mentorId", "fullName email")
      .sort({ dueDate: 1 });

    return res.status(200).json({
      success: true,
      count: tasks.length,
      tasks
    });

  } catch (error) {
    console.error("Get My Tasks Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch your tasks."
    });
  }
};


// =====================================================
// 3. MENTOR: VIEW TASKS ASSIGNED BY LOGGED-IN MENTOR
// =====================================================

exports.getMentorTasks = async (req, res) => {
  try {
    const mentorId = getUserId(req);
    const organizationId = getOrganizationId(req);

    if (!mentorId || !organizationId) {
      return res.status(401).json({
        success: false,
        message: "Authentication information is missing."
      });
    }

    if (req.user.role !== "MENTOR") {
      return res.status(403).json({
        success: false,
        message: "Only mentors can access this endpoint."
      });
    }

    const tasks = await Task.find({ mentorId, organizationId })
      .populate({
        path: "internId",
        populate: { path: "userId", select: "fullName email" }
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: tasks.length,
      tasks
    });

  } catch (error) {
    console.error("Get Mentor Tasks Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch mentor tasks."
    });
  }
};


// =====================================================
// 4. MENTOR/CANDIDATE: VIEW SINGLE TASK
// =====================================================

exports.getTaskById = async (req, res) => {
  try {
    const userId = getUserId(req);
    const organizationId = getOrganizationId(req);
    const { id } = req.params;

    if (!userId || !organizationId) {
      return res.status(401).json({
        success: false,
        message: "Authentication information is missing."
      });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID."
      });
    }

    const task = await Task.findOne({ _id: id, organizationId })
      .populate("mentorId", "fullName email")
      .populate({
        path: "internId",
        populate: { path: "userId", select: "fullName email" }
      });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found."
      });
    }

    const isMentor =
      req.user.role === "MENTOR" &&
      String(task.mentorId?._id || task.mentorId) === String(userId);

    const isCandidate =
      req.user.role === "CANDIDATE" &&
      String(task.internId?.userId?._id || task.internId?.userId) === String(userId);

    if (!isMentor && !isCandidate) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this task."
      });
    }

    return res.status(200).json({ success: true, task });

  } catch (error) {
    console.error("Get Task Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch task."
    });
  }
};


// =====================================================
// 5. CANDIDATE: UPDATE TASK PROGRESS
// =====================================================

exports.updateTaskStatus = async (req, res) => {
  try {
    const userId = getUserId(req);
    const organizationId = getOrganizationId(req);
    const { id } = req.params;
    const { status } = req.body;

    if (!userId || !organizationId) {
      return res.status(401).json({
        success: false,
        message: "Authentication information is missing."
      });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID."
      });
    }

    if (req.user.role !== "CANDIDATE") {
      return res.status(403).json({
        success: false,
        message: "Only candidates can update task progress."
      });
    }

    if (status !== "IN_PROGRESS") {
      return res.status(400).json({
        success: false,
        message: "Candidates can only change task status to IN_PROGRESS. Submit your work for mentor review."
      });
    }

    const intern = await Intern.findOne({ userId, organizationId });

    if (!intern) {
      return res.status(404).json({
        success: false,
        message: "Internship record not found."
      });
    }

    const task = await Task.findOne({
      _id: id,
      internId: intern._id,
      organizationId
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found or not assigned to you."
      });
    }

    if (["COMPLETED", "EXPIRED", "OVERDUE"].includes(task.status)) {
      return res.status(400).json({
        success: false,
        message: "This task cannot be updated."
      });
    }

    if (new Date() > task.dueDate) {
      return res.status(400).json({
        success: false,
        message: "The task due date has passed. Contact your mentor."
      });
    }

    task.status = "IN_PROGRESS";
    await task.save();

    return res.status(200).json({
      success: true,
      message: "Task progress updated successfully.",
      task
    });

  } catch (error) {
    console.error("Update Task Status Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update task status."
    });
  }
};


// =====================================================
// 6. MENTOR: AI ASSIGN TASK TO ONE INTERN
// =====================================================

exports.assignTaskWithAI = async (req, res) => {
  try {
    const mentorId = getUserId(req);
    const organizationId = getOrganizationId(req);

    if (!mentorId || !organizationId) {
      return res.status(401).json({ success: false, message: 'Authentication information is missing.' });
    }
    if (req.user.role !== 'MENTOR') {
      return res.status(403).json({ success: false, message: 'Only mentors can assign tasks.' });
    }

    const { internId, domain, mode } = req.body;
    const allowedDomains = ['Web design', 'Android', 'AI', 'Desktop Application', 'Other'];
    const allowedModes = ['EASY', 'MEDIUM', 'HARD'];

    if (!internId || !mongoose.isValidObjectId(internId)) {
      return res.status(400).json({ success: false, message: 'Invalid intern ID.' });
    }
    if (!allowedDomains.includes(domain)) {
      return res.status(400).json({ success: false, message: 'Invalid domain.' });
    }
    if (!allowedModes.includes(String(mode).toUpperCase())) {
      return res.status(400).json({ success: false, message: 'Invalid mode. Use EASY, MEDIUM or HARD.' });
    }

    const intern = await Intern.findOne({
      _id: internId,
      organizationId,
      mentorId,
      internshipStatus: 'ACTIVE',
    });
    if (!intern) {
      return res.status(404).json({ success: false, message: 'Active intern assigned to you was not found.' });
    }

    const ai = await generateInternTaskWithRetry({
      domain,
      mode: String(mode).toUpperCase()
    });

    const assignedDate = new Date();
    const dueDays = mode.toUpperCase() === 'HARD' ? 5 : mode.toUpperCase() === 'MEDIUM' ? 3 : 2;
    const dueDate = new Date(assignedDate.getTime() + dueDays * 24 * 60 * 60 * 1000);

    const task = await Task.create({
      organizationId,
      internId,
      mentorId,
      openingId: intern.openingId,
      title: String(ai.title || 'AI Generated Task').trim(),
      taskCode: generateTaskCode("AI"),
      description: String(ai.description || '').trim(),
      priority: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(ai.priority) ? ai.priority : 'MEDIUM',
      frequency: 'ONCE',
      assignedDate,
      dueDate,
      status: 'ASSIGNED',
    });

    return res.status(201).json({
      success: true,
      message: 'AI task generated and assigned successfully.',
      task,
    });
  } catch (error) {
    console.error('AI Assign Task Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to generate AI task.',
      error: error.message,
    });
  }
};


// =====================================================
// 7. MENTOR: AI ASSIGN TASK TO ALL ACTIVE INTERNS
// =====================================================

exports.assignTaskWithAIAll = async (req, res) => {
  try {
    const mentorId = getUserId(req);
    const organizationId = getOrganizationId(req);

    if (!mentorId || !organizationId) {
      return res.status(401).json({
        success: false,
        message: "Authentication information is missing."
      });
    }

    if (req.user.role !== "MENTOR") {
      return res.status(403).json({
        success: false,
        message: "Only mentors can assign tasks."
      });
    }

    const { domain, mode } = req.body;
    const allowedDomains = ["Web design", "Android", "AI", "Desktop Application", "Other"];
    const allowedModes = ["EASY", "MEDIUM", "HARD"];

    if (!allowedDomains.includes(domain)) {
      return res.status(400).json({
        success: false,
        message: "Invalid domain."
      });
    }

    if (!allowedModes.includes(String(mode).toUpperCase())) {
      return res.status(400).json({
        success: false,
        message: "Invalid mode. Use EASY, MEDIUM or HARD."
      });
    }

    const interns = await Intern.find({
      organizationId,
      mentorId,
      internshipStatus: "ACTIVE"
    });

    if (!interns.length) {
      return res.status(404).json({
        success: false,
        message: "No active interns assigned to you were found."
      });
    }

    const ai = await generateInternTaskWithRetry({
      domain,
      mode: String(mode).toUpperCase()
    });

    const assignedDate = new Date();
    const dueDays =
      String(mode).toUpperCase() === "HARD"
        ? 5
        : String(mode).toUpperCase() === "MEDIUM"
        ? 3
        : 2;
    const dueDate = new Date(
      assignedDate.getTime() + dueDays * 24 * 60 * 60 * 1000
    );

    const created = [];

    for (const intern of interns) {
      const task = await Task.create({
        organizationId,
        internId: intern._id,
        mentorId,
        openingId: intern.openingId,
        title: String(ai.title || "AI Generated Task").trim(),
        taskCode: `AI-${Date.now()}-${Math.floor(Math.random() * 10000)}-${String(intern._id).slice(-4)}`,
        description: String(ai.description || "").trim(),
        priority: ["LOW", "MEDIUM", "HIGH", "URGENT"].includes(ai.priority)
          ? ai.priority
          : "MEDIUM",
        frequency: "ONCE",
        assignedDate,
        dueDate,
        status: "ASSIGNED"
      });
      created.push(task);
    }

    return res.status(201).json({
      success: true,
      message: `AI task generated and assigned to ${created.length} active intern(s).`,
      count: created.length,
      task: created[0],
      tasks: created
    });

  } catch (error) {
    console.error("AI Assign All Task Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate AI task.",
      error: error.message
    });
  }
};