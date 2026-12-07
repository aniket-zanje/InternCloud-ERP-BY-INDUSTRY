const mongoose = require('mongoose');
const Intern = require('../models/Intern');
const User = require('../models/User');
const Task = require('../models/Task');
const Attendance = require('../models/Attendance');
const TaskSubmission = require('../models/TaskSubmission');
const { getAttendanceSummary } = require('../utils/attendance');
const { getStaticAi } = require('../utils/staticAi');
const { getMetrics, buildCriteria } = require('../utils/internMetrics');
const { getInternContext } = require('../utils/internContext');

const scope = (req) => ({ organizationId: req.user.organizationId, mentorId: req.user._id });
const mentorOnly = (req, res) => {
  if (req.user.role !== 'MENTOR') { res.status(403).json({ message: 'Mentor access only.' }); return false; }
  return true;
};

exports.getInterns = async (req, res) => {
  if (!mentorOnly(req,res)) return;
  try {
    const interns = await Intern.find(scope(req)).sort({ createdAt: -1 }).populate('userId','fullName email phone profileImage').lean();
    const ids = interns.map(i => i._id);
    const [tasks, attendance] = await Promise.all([
      Task.find({ organizationId:req.user.organizationId, internId:{$in:ids} }).select('internId status').lean(),
      Attendance.find({ organizationId:req.user.organizationId, internId:{$in:ids} }).select('internId status').lean()
    ]);
    res.json({ interns: interns.map(i => {
      const ts=tasks.filter(t=>String(t.internId)===String(i._id));
      const ar=attendance.filter(a=>String(a.internId)===String(i._id));
      const eligible=ar.filter(a=>a.status!=='LEAVE');
      const attended=eligible.reduce((n,a)=>n+(a.status==='PRESENT'?1:a.status==='HALF_DAY'?.5:0),0);
      return {...i, taskStats:{total:ts.length,completed:ts.filter(t=>t.status==='COMPLETED').length,pending:ts.filter(t=>['ASSIGNED','IN_PROGRESS'].includes(t.status)).length,submitted:ts.filter(t=>t.status==='SUBMITTED').length}, attendancePercent:eligible.length?Math.round(attended/eligible.length*100):0};
    })});
  } catch(e) { console.error(e); res.status(500).json({message:'Unable to load interns.'}); }
};

exports.getInternDetail = async (req,res) => {
 if (!mentorOnly(req,res)) return;
 try {
  if (!mongoose.isValidObjectId(req.params.internId)) return res.status(400).json({message:'Invalid intern ID.'});
  const intern=await Intern.findOne({...scope(req),_id:req.params.internId}).populate('userId','fullName email phone profileImage').lean();
  if(!intern) return res.status(404).json({message:'Intern not found.'});
  const [tasks, attendance, submissions]=await Promise.all([
   Task.find({organizationId:req.user.organizationId,internId:intern._id}).sort({dueDate:1}).lean(),
   Attendance.find({organizationId:req.user.organizationId,internId:intern._id}).sort({attendanceDate:-1}).lean(),
   TaskSubmission.find({organizationId:req.user.organizationId,internId:intern._id}).sort({submittedAt:-1}).lean()
  ]);
  const eligible=attendance.filter(a=>a.status!=='LEAVE');
  const attended=eligible.reduce((n,a)=>n+(a.status==='PRESENT'?1:a.status==='HALF_DAY'?.5:0),0);
  const attendancePercent=eligible.length?Math.round(attended/eligible.length*100):0;
  const ai=getStaticAi();
  const metrics={taskCompletion:tasks.length?Math.round(tasks.filter(t=>t.status==='COMPLETED').length/tasks.length*100):0,attendancePercent,aiScore:ai.score};
  const ctx=await getInternContext({intern,user:intern.userId});
  const internMetrics=await getMetrics(ctx);
  res.json({intern,tasks,attendance,submissions,metrics,ai,certificate:{criteria:buildCriteria(internMetrics)} });
 } catch(e){console.error(e);res.status(500).json({message:'Unable to load intern details.'});}
};
