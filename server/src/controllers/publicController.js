const VirtualId = require('../models/VirtualId');
const Intern = require('../models/Intern');
const User = require('../models/User');
const Organization = require('../models/Organization');
const InternshipOpening = require('../models/InternshipOpening');
const Application = require('../models/Application');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { toKey, todayKey } = require('../utils/dates');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const activeOrganizationIds = async () => {
  const now = new Date();
  const organizations = await Organization.find({
    status: 'ACTIVE',
    $and: [
      { $or: [{ accessStartDate: null }, { accessStartDate: { $lte: now } }] },
      { $or: [{ accessEndDate: null }, { accessEndDate: { $gte: now } }] }
    ]
  }).select('_id');
  return organizations.map((organization) => organization._id);
};

const openingCard = (opening, applicationCount = 0) => ({
  id: String(opening._id),
  title: opening.title,
  domain: opening.domain,
  description: opening.description,
  requiredSkills: opening.requiredSkills,
  durationWeeks: opening.durationWeeks,
  startDate: opening.startDate,
  endDate: opening.endDate,
  totalSeats: opening.totalSeats,
  availableSeats: opening.availableSeats,
  stipendType: opening.stipendType,
  stipendAmount: opening.stipendAmount,
  createdAt: opening.createdAt,
  applicationCount,
  organization: opening.organizationId ? {
    id: String(opening.organizationId._id),
    name: opening.organizationId.organizationName,
    code: opening.organizationId.organizationCode,
    industry: opening.organizationId.industry,
    logo: opening.organizationId.logo,
    website: opening.organizationId.website,
    address: opening.organizationId.address
  } : null
});

// GET /api/public/companies
exports.getCompanies = asyncHandler(async (_req, res) => {
  const organizationIds = await activeOrganizationIds();
  const companies = await Organization.aggregate([
    { $match: { _id: { $in: organizationIds } } },
    { $lookup: {
      from: 'internshipopenings',
      let: { organizationId: '$_id' },
      pipeline: [
        { $match: { $expr: { $and: [{ $eq: ['$organizationId', '$$organizationId'] }, { $eq: ['$status', 'OPEN'] }, { $gt: ['$availableSeats', 0] }] } } },
        { $count: 'count' }
      ],
      as: 'openingCounts'
    } },
    { $project: {
      _id: 1, organizationName: 1, organizationCode: 1, industry: 1, logo: 1, website: 1,
      internshipCount: { $ifNull: [{ $arrayElemAt: ['$openingCounts.count', 0] }, 0] }
    } },
    { $match: { internshipCount: { $gt: 0 } } },
    { $sort: { organizationName: 1 } }
  ]);
  res.json({ companies: companies.map((company) => ({
    id: String(company._id), name: company.organizationName, code: company.organizationCode,
    industry: company.industry, logo: company.logo, website: company.website,
    internshipCount: company.internshipCount
  })) });
});

// GET /api/public/domains
exports.getDomains = asyncHandler(async (_req, res) => {
  const organizationIds = await activeOrganizationIds();
  const domains = await InternshipOpening.aggregate([
    { $match: { organizationId: { $in: organizationIds }, status: 'OPEN', availableSeats: { $gt: 0 } } },
    { $group: { _id: '$domain', count: { $sum: 1 }, openings: { $push: { title: '$title' } } } },
    { $sort: { count: -1, _id: 1 } }
  ]);
  res.json({ domains: domains.map((domain) => ({ name: domain._id, count: domain.count })) });
});

// GET /api/public/internships
exports.getInternships = asyncHandler(async (req, res) => {
  const organizationIds = await activeOrganizationIds();
  const filter = {
    organizationId: { $in: organizationIds },
    status: 'OPEN',
    availableSeats: { $gt: 0 }
  };
  const domain = String(req.query.domain || '').trim();
  const company = String(req.query.company || '').trim();
  const search = String(req.query.search || '').trim();
  if (domain) filter.domain = new RegExp(`^${escapeRegex(domain)}$`, 'i');
  if (company) filter.organizationId = company;
  if (search) {
    const matcher = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: matcher }, { domain: matcher }, { description: matcher }, { requiredSkills: matcher }];
  }

  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(30, Math.max(1, Number.parseInt(req.query.limit, 10) || 9));
  const sort = String(req.query.sort || 'newest');
  const sortBy = sort === 'stipend' ? { stipendAmount: -1, createdAt: -1 } : { createdAt: -1 };
  const total = await InternshipOpening.countDocuments(filter);
  let openings;
  if (sort === 'trending') {
    openings = await InternshipOpening.find(filter)
      .populate('organizationId', 'organizationName organizationCode industry logo website address').lean();
  } else {
    openings = await InternshipOpening.find(filter).sort(sortBy)
      .skip((page - 1) * limit).limit(limit)
      .populate('organizationId', 'organizationName organizationCode industry logo website address').lean();
  }
  const counts = await Application.aggregate([
    { $match: { openingId: { $in: openings.map((opening) => opening._id) }, applicationStatus: { $ne: 'WITHDRAWN' } } },
    { $group: { _id: '$openingId', count: { $sum: 1 } } }
  ]);
  const countMap = new Map(counts.map((row) => [String(row._id), row.count]));
  const bestStipend = await InternshipOpening.findOne(filter).sort({ stipendAmount: -1 }).select('_id stipendAmount').lean();
  const now = Date.now();
  let cards = openings.map((opening) => {
    const applicationCount = countMap.get(String(opening._id)) || 0;
    const badges = [];
    if (opening.createdAt && now - new Date(opening.createdAt).getTime() <= 7 * 86400000) badges.push({ label: 'New', tone: 'new' });
    if (bestStipend?.stipendAmount > 0 && opening.stipendAmount === bestStipend.stipendAmount) badges.push({ label: 'Best stipend', tone: 'stipend' });
    const endTime = opening.endDate ? new Date(opening.endDate).getTime() : null;
    if (endTime && endTime >= now && endTime - now <= 30 * 86400000) badges.push({ label: 'Expiring soon', tone: 'expiring' });
    if (sort === 'trending' && applicationCount > 0) badges.push({ label: 'Trending', tone: 'trending' });
    return { ...openingCard(opening, applicationCount), badges, premium: badges.some((badge) => badge.tone === 'stipend') };
  });
  if (sort === 'trending') {
    cards.sort((left, right) => right.applicationCount - left.applicationCount || new Date(right.createdAt) - new Date(left.createdAt));
    cards = cards.slice((page - 1) * limit, page * limit);
  }
  res.json({ internships: cards, page, limit, total, pages: Math.ceil(total / limit) });
});

// GET /api/public/internships/:id
exports.getInternship = asyncHandler(async (req, res) => {
  const organizationIds = await activeOrganizationIds();
  const opening = await InternshipOpening.findOne({
    _id: req.params.id, organizationId: { $in: organizationIds }, status: 'OPEN', availableSeats: { $gt: 0 }
  }).populate('organizationId', 'organizationName organizationCode industry logo website address').lean();
  if (!opening) throw httpError(404, 'Internship is not available');
  const applicationCount = await Application.countDocuments({ openingId: opening._id, applicationStatus: { $ne: 'WITHDRAWN' } });
  res.json({ internship: openingCard(opening, applicationCount) });
});

// POST /api/public/internships/:id/apply (authenticated candidate)
exports.applyToInternship = asyncHandler(async (req, res) => {
  if (req.user.role !== 'CANDIDATE') throw httpError(403, 'Only intern candidates can apply');
  const organizationIds = await activeOrganizationIds();
  const opening = await InternshipOpening.findOne({
    _id: req.params.id, organizationId: { $in: organizationIds }, status: 'OPEN', availableSeats: { $gt: 0 }
  }).select('_id organizationId');
  if (!opening) throw httpError(404, 'This internship is no longer accepting applications');
  const existing = await Application.findOne({ openingId: opening._id, candidateId: req.user._id });
  if (existing) throw httpError(409, 'You have already applied to this internship');
  const application = await Application.create({
    organizationId: opening.organizationId,
    openingId: opening._id,
    candidateId: req.user._id,
    applicationStatus: 'SUBMITTED',
    coverLetter: String(req.body.coverLetter || '').trim(),
    resumeUrl: String(req.body.resumeUrl || '').trim() || undefined
  });
  res.status(201).json({ application: {
    id: String(application._id), openingId: String(application.openingId),
    applicationStatus: application.applicationStatus, createdAt: application.createdAt
  } });
});

// GET /api/public/verify/:number   (no login - this is what the ID-card QR code opens)
exports.verifyVirtualId = asyncHandler(async (req, res) => {
  const number = String(req.params.number || '').trim().toUpperCase();
  const vid = await VirtualId.findOne({ virtualIdNumber: number });
  if (!vid) throw httpError(404, 'This ID could not be verified');

  const [intern, user, org] = await Promise.all([
    Intern.findById(vid.internId).select('domain internshipStatus endDate').lean(),
    User.findById(vid.userId).select('fullName').lean(),
    Organization.findById(vid.organizationId).select('organizationName').lean()
  ]);

  const validTill = toKey(vid.expiryDate || intern?.endDate);
  const valid =
    vid.status === 'ACTIVE' && intern?.internshipStatus !== 'TERMINATED' && validTill >= todayKey();

  // Only non-sensitive details are exposed publicly
  res.json({
    valid,
    status: vid.status,
    name: user?.fullName,
    domain: intern?.domain,
    organization: org?.organizationName,
    virtualIdNumber: vid.virtualIdNumber,
    validTill
  });
});
