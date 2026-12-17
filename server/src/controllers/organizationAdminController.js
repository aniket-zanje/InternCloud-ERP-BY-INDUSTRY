const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');
const Application = require('../models/Application');
const Announcement = require('../models/Announcement');
const Intern = require('../models/Intern');
const InternshipOpening = require('../models/InternshipOpening');
const Organization = require('../models/Organization');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { decryptCredential, encryptCredential } = require('../utils/credentialVault');

const organizationFilter = (req) => ({ organizationId: req.user.organizationId });
const reviewableStatuses = ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED'];

const generateStudentId = async (organization) => {
  const code = String(organization.organizationCode || 'ORG').replace(/[^A-Z0-9]/gi, '').toUpperCase();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
    const studentId = `IC-${code}-${new Date().getFullYear()}-${suffix}`;
    if (!await User.exists({ studentId })) return studentId;
  }
  throw new Error('Unable to allocate a unique student ID');
};

const getOrCreateCredentials = async (candidate, organization) => {
  if (candidate.studentId && candidate.credentialVault) {
    return {
      studentId: candidate.studentId,
      password: decryptCredential(candidate.credentialVault),
      generated: false
    };
  }

  const studentId = candidate.studentId || await generateStudentId(organization);
  const password = crypto.randomBytes(18).toString('base64url');
  candidate.studentId = studentId;
  candidate.passwordHash = await bcrypt.hash(password, 10);
  candidate.credentialVault = encryptCredential(password);
  await candidate.save();
  return { studentId, password, generated: true };
};

const internDates = (opening) => {
  const startDate = opening.startDate || new Date();
  const durationWeeks = Math.max(1, Number(opening.durationWeeks) || 1);
  const endDate = opening.endDate && opening.endDate >= startDate
    ? opening.endDate
    : new Date(startDate.getTime() + durationWeeks * 7 * 86400000);
  return { startDate, endDate };
};

const createInternFromApplication = async ({ application, opening, candidate, admin }) => {
  const existing = await Intern.findOne({ applicationId: application._id });
  if (existing) return { intern: existing, seatReserved: false, created: false };

  const reservedOpening = await InternshipOpening.findOneAndUpdate(
    {
      _id: opening._id,
      organizationId: admin.organizationId,
      status: 'OPEN',
      availableSeats: { $gt: 0 }
    },
    { $inc: { availableSeats: -1 } },
    { returnDocument: 'after' }
  );
  if (!reservedOpening) {
    throw httpError(409, 'This internship is closed or has no available seats');
  }

  try {
    const intern = await Intern.create({
      organizationId: admin.organizationId,
      userId: candidate._id,
      applicationId: application._id,
      openingId: opening._id,
      assignedBy: admin._id,
      domain: opening.domain,
      projectTitle: opening.title,
      ...internDates(opening),
      internshipStatus: 'ACTIVE',
      internshipType: opening.stipendType
    });
    return { intern, seatReserved: true, created: true };
  } catch (error) {
    await InternshipOpening.updateOne(
      { _id: opening._id, organizationId: admin.organizationId },
      { $inc: { availableSeats: 1 } }
    );
    throw error;
  }
};

const openingInput = (body) => {
  const totalSeats = Number(body.totalSeats);
  const durationWeeks = Number(body.durationWeeks);
  const stipendAmount = body.stipendAmount === '' || body.stipendAmount == null
    ? undefined
    : Number(body.stipendAmount);
  const requiredSkills = Array.isArray(body.requiredSkills)
    ? body.requiredSkills
    : String(body.requiredSkills || '').split(',');

  if (!String(body.title || '').trim() || !String(body.domain || '').trim()) {
    throw httpError(400, 'Internship title and domain are required');
  }
  if (!Number.isInteger(durationWeeks) || durationWeeks < 1) {
    throw httpError(400, 'Duration must be a positive number of weeks');
  }
  if (!Number.isInteger(totalSeats) || totalSeats < 1) {
    throw httpError(400, 'At least one internship seat is required');
  }
  if (!['PAID', 'UNPAID', 'PERFORMANCE_BASED'].includes(body.stipendType)) {
    throw httpError(400, 'Choose a valid stipend type');
  }
  if (stipendAmount !== undefined && (!Number.isFinite(stipendAmount) || stipendAmount < 0)) {
    throw httpError(400, 'Stipend amount must be zero or more');
  }

  const startDate = body.startDate ? new Date(`${body.startDate}T00:00:00.000Z`) : undefined;
  const endDate = body.endDate ? new Date(`${body.endDate}T23:59:59.999Z`) : undefined;
  if ((startDate && Number.isNaN(startDate.getTime())) || (endDate && Number.isNaN(endDate.getTime()))) {
    throw httpError(400, 'Enter valid internship dates');
  }
  if (startDate && endDate && endDate < startDate) {
    throw httpError(400, 'End date cannot be before start date');
  }
  if (body.status !== undefined && !['DRAFT', 'OPEN', 'CLOSED', 'CANCELLED'].includes(body.status)) {
    throw httpError(400, 'Choose a valid internship status');
  }

  return {
    title: String(body.title).trim(),
    domain: String(body.domain).trim(),
    description: String(body.description || '').trim(),
    requiredSkills: requiredSkills.map((skill) => String(skill).trim()).filter(Boolean),
    durationWeeks,
    startDate,
    endDate,
    totalSeats,
    stipendType: body.stipendType,
    stipendAmount,
    status: body.status || 'DRAFT'
  };
};

exports.getDashboard = asyncHandler(async (req, res) => {
  const filter = organizationFilter(req);
  const [openings, applications, pendingApplications, interns] = await Promise.all([
    InternshipOpening.countDocuments(filter),
    Application.countDocuments(filter),
    Application.countDocuments({ ...filter, applicationStatus: { $in: ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED'] } }),
    Intern.countDocuments({ ...filter, internshipStatus: 'ACTIVE' })
  ]);
  const recentOpenings = await InternshipOpening.find(filter).sort({ createdAt: -1 }).limit(5).lean();
  const applicationCounts = await Application.aggregate([
    { $match: { organizationId: req.user.organizationId, applicationStatus: { $ne: 'WITHDRAWN' } } },
    { $group: { _id: '$openingId', count: { $sum: 1 } } }
  ]);
  const counts = new Map(applicationCounts.map(({ _id, count }) => [String(_id), count]));

  res.json({
    stats: { openings, applications, pendingApplications, interns },
    recentOpenings: recentOpenings.map((opening) => ({
      id: String(opening._id),
      title: opening.title,
      domain: opening.domain,
      status: opening.status,
      availableSeats: opening.availableSeats,
      totalSeats: opening.totalSeats,
      createdAt: opening.createdAt,
      applicationCount: counts.get(String(opening._id)) || 0
    }))
  });
});

exports.getOpenings = asyncHandler(async (req, res) => {
  const filter = organizationFilter(req);
  const openings = await InternshipOpening.find(filter).sort({ createdAt: -1 }).lean();
  const counts = await Application.aggregate([
    { $match: { organizationId: req.user.organizationId, applicationStatus: { $ne: 'WITHDRAWN' } } },
    { $group: { _id: '$openingId', count: { $sum: 1 } } }
  ]);
  const countMap = new Map(counts.map(({ _id, count }) => [String(_id), count]));

  res.json({
    openings: openings.map((opening) => ({
      ...opening,
      id: String(opening._id),
      applicationCount: countMap.get(String(opening._id)) || 0
    }))
  });
});

exports.createOpening = asyncHandler(async (req, res) => {
  const input = openingInput(req.body);
  const opening = await InternshipOpening.create({
    ...input,
    organizationId: req.user.organizationId,
    createdBy: req.user._id,
    availableSeats: input.totalSeats
  });
  res.status(201).json({ opening });
});

exports.updateOpening = asyncHandler(async (req, res) => {
  const opening = await InternshipOpening.findOne({
    _id: req.params.openingId,
    ...organizationFilter(req)
  });
  if (!opening) throw httpError(404, 'Internship opening not found');

  const input = openingInput({ ...opening.toObject(), ...req.body });
  const seatsTaken = Math.max(0, opening.totalSeats - opening.availableSeats);
  if (input.totalSeats < seatsTaken) {
    throw httpError(400, 'Total seats cannot be less than the number of seats already taken');
  }
  Object.assign(opening, input, { availableSeats: input.totalSeats - seatsTaken });
  await opening.save();
  res.json({ opening });
});

exports.deleteOpening = asyncHandler(async (req, res) => {
  const opening = await InternshipOpening.findOne({
    _id: req.params.openingId,
    ...organizationFilter(req)
  });
  if (!opening) throw httpError(404, 'Internship opening not found');
  const applications = await Application.countDocuments({
    organizationId: req.user.organizationId,
    openingId: opening._id,
    applicationStatus: { $ne: 'WITHDRAWN' }
  });
  if (applications) {
    throw httpError(409, 'This internship has applications. Close it instead of deleting it.');
  }
  await opening.deleteOne();
  res.json({ deleted: true, id: String(opening._id) });
});

exports.getApplications = asyncHandler(async (req, res) => {
  const filter = { organizationId: req.user.organizationId };
  const status = String(req.query.status || '').trim();
  const openingId = String(req.query.openingId || '').trim();
  if (status && status !== 'ALL') filter.applicationStatus = status;
  if (openingId) filter.openingId = openingId;

  const applications = await Application.find(filter)
    .populate('candidateId', 'fullName email')
    .populate('openingId', 'title domain')
    .sort({ createdAt: -1 })
    .limit(500)
    .lean();
  res.json({ applications });
});

exports.updateApplicationStatus = asyncHandler(async (req, res) => {
  const allowedStatuses = ['UNDER_REVIEW', 'SHORTLISTED', 'SELECTED', 'REJECTED'];
  const status = String(req.body.status || '').toUpperCase();
  if (!allowedStatuses.includes(status)) {
    throw httpError(400, 'Choose a valid application decision');
  }

  const application = await Application.findOne({
    _id: req.params.applicationId,
    organizationId: req.user.organizationId
  });
  if (!application) throw httpError(404, 'Application not found');
  if (['WITHDRAWN', 'DRAFT'].includes(application.applicationStatus)) {
    throw httpError(409, 'This application cannot be reviewed');
  }

  if (status === 'REJECTED') {
    if (application.applicationStatus === 'SELECTED') {
      throw httpError(409, 'An accepted applicant cannot be rejected from this pipeline');
    }
    const deleted = await Application.findOneAndDelete({
      _id: application._id,
      organizationId: req.user.organizationId,
      applicationStatus: { $in: reviewableStatuses }
    });
    if (!deleted) throw httpError(409, 'This application was updated by another administrator');
    return res.json({ deleted: true, applicationId: String(deleted._id) });
  }

  if (status !== 'SELECTED') {
    if (application.applicationStatus === 'SELECTED') {
      throw httpError(409, 'An accepted application cannot return to review');
    }
    const updates = {
      applicationStatus: status,
      reviewedBy: req.user._id,
      reviewedAt: new Date()
    };
    if (req.body.remarks !== undefined) updates.remarks = String(req.body.remarks).trim();
    const updated = await Application.findOneAndUpdate(
      {
        _id: application._id,
        organizationId: req.user.organizationId,
        applicationStatus: application.applicationStatus
      },
      { $set: updates },
      { returnDocument: 'after' }
    );
    if (!updated) throw httpError(409, 'This application was updated by another administrator');
    return res.json({ application: updated });
  }

  if (application.applicationStatus === 'SELECTED') {
    return res.json({ application, credentials: null });
  }
  if (!reviewableStatuses.includes(application.applicationStatus)) {
    throw httpError(409, 'This application is not ready to be accepted');
  }

  const [candidate, organization, opening] = await Promise.all([
    User.findOne({
      _id: application.candidateId,
      organizationId: req.user.organizationId,
      role: 'CANDIDATE'
    }).select('+credentialVault'),
    Organization.findById(req.user.organizationId).select('organizationCode'),
    InternshipOpening.findOne({
      _id: application.openingId,
      organizationId: req.user.organizationId
    })
  ]);
  if (!candidate) throw httpError(404, 'Applicant account not found');
  if (!organization || !opening) throw httpError(404, 'Organization or internship opening not found');

  const previousStatus = application.applicationStatus;
  const previousReview = { reviewedBy: application.reviewedBy, reviewedAt: application.reviewedAt };
  const previousCredentials = {
    studentId: candidate.studentId,
    passwordHash: candidate.passwordHash,
    credentialVault: candidate.credentialVault
  };
  const updates = { applicationStatus: 'SELECTED', reviewedBy: req.user._id, reviewedAt: new Date() };
  if (req.body.remarks !== undefined) updates.remarks = String(req.body.remarks).trim();
  const claimed = await Application.findOneAndUpdate(
    { _id: application._id, organizationId: req.user.organizationId, applicationStatus: previousStatus },
    { $set: updates },
    { returnDocument: 'after' }
  );
  if (!claimed) throw httpError(409, 'This application was updated by another administrator');

  let credentialsSaved = false;
  let createdIntern;
  let seatReserved = false;
  try {
    const internResult = await createInternFromApplication({
      application: claimed, opening, candidate, admin: req.user
    });
    createdIntern = internResult.created ? internResult.intern : undefined;
    seatReserved = internResult.seatReserved;
    const credentials = await getOrCreateCredentials(candidate, organization);
    credentialsSaved = credentials.generated;
    return res.json({
      application: claimed,
      credentials: { studentId: credentials.studentId, password: credentials.password }
    });
  } catch (error) {
    if (createdIntern) await Intern.deleteOne({ _id: createdIntern._id });
    if (seatReserved) {
      await InternshipOpening.updateOne(
        { _id: opening._id, organizationId: req.user.organizationId },
        { $inc: { availableSeats: 1 } }
      );
    }
    if (credentialsSaved) {
      candidate.studentId = previousCredentials.studentId;
      candidate.passwordHash = previousCredentials.passwordHash;
      candidate.credentialVault = previousCredentials.credentialVault;
      await candidate.save();
    }
    await Application.updateOne(
      { _id: claimed._id, applicationStatus: 'SELECTED' },
      { $set: { applicationStatus: previousStatus, ...previousReview } }
    );
    throw error;
  }
});

exports.getActiveApplicants = asyncHandler(async (req, res) => {
  const applications = await Application.find({
    organizationId: req.user.organizationId,
    applicationStatus: 'SELECTED'
  })
    .populate('candidateId', 'fullName email studentId +credentialVault')
    .populate('openingId', 'title domain durationWeeks startDate endDate stipendType')
    .sort({ reviewedAt: -1, createdAt: -1 })
    .lean();
  const applicationIds = applications.map((application) => application._id);
  const interns = await Intern.find({
    organizationId: req.user.organizationId,
    applicationId: { $in: applicationIds }
  }).select('applicationId internshipStatus startDate endDate').lean();
  const internMap = new Map(interns.map((intern) => [String(intern.applicationId), intern]));

  res.json({
    applicants: applications.map((application) => ({
      applicationId: String(application._id),
      name: application.candidateId?.fullName || 'Candidate',
      email: application.candidateId?.email || '',
      studentId: application.candidateId?.studentId || null,
      hasCredentials: Boolean(application.candidateId?.credentialVault),
      internship: application.openingId ? {
        id: String(application.openingId._id),
        title: application.openingId.title,
        domain: application.openingId.domain,
        durationWeeks: application.openingId.durationWeeks,
        startDate: application.openingId.startDate,
        endDate: application.openingId.endDate,
        stipendType: application.openingId.stipendType
      } : null,
      intern: internMap.get(String(application._id)) || null,
      acceptedAt: application.reviewedAt || application.updatedAt
    }))
  });
});

exports.getApplicantCredentials = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    _id: req.params.applicationId,
    organizationId: req.user.organizationId,
    applicationStatus: 'SELECTED'
  });
  if (!application) throw httpError(404, 'Active applicant not found');

  const [candidate, organization] = await Promise.all([
    User.findOne({
      _id: application.candidateId,
      organizationId: req.user.organizationId,
      role: 'CANDIDATE'
    }).select('+credentialVault'),
    Organization.findById(req.user.organizationId).select('organizationCode')
  ]);
  if (!candidate || !organization) throw httpError(404, 'Applicant account or organization not found');

  const credentials = await getOrCreateCredentials(candidate, organization);
  res.json({
    credentials: {
      studentId: credentials.studentId,
      password: credentials.password,
      generated: credentials.generated
    }
  });
});

exports.getAnnouncements = asyncHandler(async (req, res) => {
  const announcements = await Announcement.find(organizationFilter(req))
    .sort({ publishAt: -1, createdAt: -1 })
    .limit(10)
    .lean();
  res.json({ announcements });
});

exports.createAnnouncement = asyncHandler(async (req, res) => {
  const title = String(req.body.title || '').trim();
  const message = String(req.body.message || '').trim();
  const audience = String(req.body.audience || 'ALL');
  const priority = String(req.body.priority || 'NORMAL');
  if (!title || !message) throw httpError(400, 'Announcement title and message are required');
  if (!['ALL', 'INTERNS', 'MENTORS', 'ADMINS'].includes(audience)) {
    throw httpError(400, 'Choose a valid announcement audience');
  }
  if (!['LOW', 'NORMAL', 'HIGH'].includes(priority)) {
    throw httpError(400, 'Choose a valid announcement priority');
  }

  const announcement = await Announcement.create({
    organizationId: req.user.organizationId,
    createdBy: req.user._id,
    title,
    message,
    audience,
    priority,
    publishAt: new Date(),
    status: 'PUBLISHED'
  });
  res.status(201).json({ announcement });
});
