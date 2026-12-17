const bcrypt = require('bcryptjs');
const Organization = require('../models/Organization');
const User = require('../models/User');
const Intern = require('../models/Intern');
const InternshipOpening = require('../models/InternshipOpening');
const AuditLog = require('../models/AuditLog');
const PlatformSetting = require('../models/PlatformSetting');
const Notification = require('../models/Notification');
const Application = require('../models/Application');
const Task = require('../models/Task');
const TaskSubmission = require('../models/TaskSubmission');
const Attendance = require('../models/Attendance');
const VirtualId = require('../models/VirtualId');
const Certification = require('../models/Certification');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.getOrganizationProfile = asyncHandler(async (req, res) => {
  if (!req.user.organizationId) {
    throw httpError(403, 'Organization is not assigned to this account');
  }

  const [organization, users, interns, mentors, openings] = await Promise.all([
    Organization.findById(req.user.organizationId).lean(),
    User.countDocuments({ organizationId: req.user.organizationId }),
    Intern.countDocuments({ organizationId: req.user.organizationId, internshipStatus: 'ACTIVE' }),
    User.countDocuments({ organizationId: req.user.organizationId, role: 'MENTOR', status: 'ACTIVE' }),
    InternshipOpening.countDocuments({ organizationId: req.user.organizationId })
  ]);

  if (!organization) {
    throw httpError(404, 'Organization not found');
  }

  res.json({
    organization: {
      id: organization._id,
      name: organization.organizationName,
      code: organization.organizationCode,
      email: organization.email,
      phone: organization.phone,
      industry: organization.industry,
      address: organization.address,
      status: organization.status,
      accessStartDate: organization.accessStartDate,
      accessEndDate: organization.accessEndDate
    },
    stats: { users, interns, mentors, openings }
  });
});

const recordAdminAction = async ({ organizationId, performedBy, action, module, entityId, entityType, newValue }) => {
  if (!organizationId) return;
  await Promise.all([
    AuditLog.create({ organizationId, performedBy, action, module, entityId, entityType, newValue }),
    Notification.create({
      organizationId,
      recipientId: performedBy,
      senderId: performedBy,
      title: action,
      message: `${module} was updated from the super-admin dashboard.`,
      notificationType: 'SYSTEM',
      relatedEntityId: entityId,
      relatedEntityType: entityType
    })
  ]);
};

exports.getOverview = asyncHandler(async (req, res) => {
  const range = String(req.query.range || '30');
  const [organizations, users, interns, openings] = await Promise.all([
    Organization.countDocuments(),
    User.countDocuments(),
    Intern.countDocuments({ internshipStatus: 'ACTIVE' }),
    InternshipOpening.countDocuments({ status: { $in: ['OPEN', 'CLOSED'] } })
  ]);

  const recentOrganizations = await Organization.find()
    .sort({ createdAt: -1 })
    .limit(5)
    .populate('primaryAdminId', 'fullName');

  const recentInternCounts = await Intern.aggregate([
    { $match: { organizationId: { $in: recentOrganizations.map((organization) => organization._id) }, internshipStatus: 'ACTIVE' } },
    { $group: { _id: '$organizationId', count: { $sum: 1 } } }
  ]);
  const recentInternMap = new Map(recentInternCounts.map((row) => [String(row._id), row.count]));

  const roleCounts = await User.aggregate([
    { $match: { role: { $ne: 'SUPER_ADMIN' } } },
    { $group: { _id: '$role', count: { $sum: 1 } } }
  ]);

  const pointCount = range === '7' ? 7 : range === '90' ? 6 : range === '365' ? 12 : 6;
  const months = [];
  for (let offset = pointCount - 1; offset >= 0; offset -= 1) {
    const date = new Date();
    if (range === '7' || range === '30') {
      date.setUTCHours(0, 0, 0, 0);
      date.setUTCDate(date.getUTCDate() - offset * (range === '7' ? 1 : 5));
    } else {
      date.setUTCMonth(date.getUTCMonth() - offset * (range === '365' ? 1 : 2), 1);
      date.setUTCHours(0, 0, 0, 0);
    }
    const next = new Date(date);
    if (range === '7' || range === '30') next.setUTCDate(next.getUTCDate() + (range === '7' ? 1 : 5));
    else next.setUTCMonth(next.getUTCMonth() + (range === '365' ? 1 : 2));
    const [organizationCount, userCount] = await Promise.all([
      Organization.countDocuments({ createdAt: { $gte: date, $lt: next } }),
      User.countDocuments({ createdAt: { $gte: date, $lt: next } })
    ]);
    months.push({
      month: range === '7' || range === '30'
        ? date.toLocaleString('en-US', { day: '2-digit', month: 'short', timeZone: 'UTC' })
        : date.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }),
      organizations: organizationCount,
      users: userCount
    });
  }

  res.json({
    stats: { organizations, users, interns, openings },
    recentOrganizations: recentOrganizations.map((organization) => ({
      id: organization._id,
      name: organization.organizationName,
      code: organization.organizationCode,
      admin: organization.primaryAdminId?.fullName || 'Not assigned',
      interns: recentInternMap.get(String(organization._id)) || 0,
      status: organization.status,
      accessStartDate: organization.accessStartDate,
      accessEndDate: organization.accessEndDate,
      createdAt: organization.createdAt
    })),
    roleCounts,
    growth: months
  });
});

exports.getOrganizations = asyncHandler(async (req, res) => {
  const search = String(req.query.search || '').trim();
  const filter = search
    ? {
        $or: [
          { organizationName: new RegExp(escapeRegex(search), 'i') },
          { organizationCode: new RegExp(escapeRegex(search), 'i') },
          { email: new RegExp(escapeRegex(search), 'i') }
        ]
      }
    : {};

  const organizations = await Organization.find(filter)
    .sort({ createdAt: -1 })
    .populate('primaryAdminId', 'fullName email');

  const ids = organizations.map((organization) => organization._id);
  const [internCounts, userCounts] = await Promise.all([
    Intern.aggregate([
      { $match: { organizationId: { $in: ids }, internshipStatus: 'ACTIVE' } },
      { $group: { _id: '$organizationId', count: { $sum: 1 } } }
    ]),
    User.aggregate([
      { $match: { organizationId: { $in: ids } } },
      { $group: { _id: '$organizationId', count: { $sum: 1 } } }
    ])
  ]);
  const internMap = new Map(internCounts.map((row) => [String(row._id), row.count]));
  const userMap = new Map(userCounts.map((row) => [String(row._id), row.count]));

  res.json({ organizations: organizations.map((organization) => ({
    id: organization._id,
    name: organization.organizationName,
    code: organization.organizationCode,
    email: organization.email,
    phone: organization.phone,
    industry: organization.industry,
    address: organization.address,
    status: organization.status,
    accessStartDate: organization.accessStartDate,
    accessEndDate: organization.accessEndDate,
    admin: organization.primaryAdminId,
    interns: internMap.get(String(organization._id)) || 0,
    users: userMap.get(String(organization._id)) || 0,
    createdAt: organization.createdAt
  })) });
});

exports.createOrganization = asyncHandler(async (req, res) => {
  const {
    organizationName, organizationCode, email, phone, address,
    industry, adminName, adminEmail, adminPassword,
    accessStartDate, accessEndDate
  } = req.body;

  if (!organizationName || !organizationCode) {
    throw httpError(400, 'Organization name and code are required');
  }

  const existing = await Organization.findOne({
    organizationCode: new RegExp(`^${escapeRegex(String(organizationCode).trim())}$`, 'i')
  });
  if (existing) throw httpError(409, 'An organization with this code already exists');

  if (accessStartDate && accessEndDate && new Date(accessEndDate) < new Date(accessStartDate)) {
    throw httpError(400, 'Access end date cannot be before the start date');
  }

  const organization = await Organization.create({
    organizationName: String(organizationName).trim(),
    organizationCode: String(organizationCode).trim().toUpperCase(),
    email: email ? String(email).trim().toLowerCase() : undefined,
    phone: phone?.trim(), address: address?.trim(), industry: industry?.trim(),
    accessStartDate: accessStartDate ? new Date(`${accessStartDate}T00:00:00.000Z`) : null,
    accessEndDate: accessEndDate ? new Date(`${accessEndDate}T23:59:59.999Z`) : null,
    createdBy: req.user._id
  });

  let admin = null;
  if (adminEmail && adminName) {
    const password = adminPassword || 'Admin@123';
    admin = await User.create({
      organizationId: organization._id,
      fullName: adminName.trim(),
      email: adminEmail.trim().toLowerCase(),
      passwordHash: await bcrypt.hash(password, 10),
      role: 'ORG_ADMIN'
    });
    organization.primaryAdminId = admin._id;
    await organization.save();
  }

  await recordAdminAction({ organizationId: organization._id, performedBy: req.user._id, action: 'Organization created', module: 'Organizations', entityId: organization._id, entityType: 'Organization', newValue: organization.organizationName });

  res.status(201).json({ organization: {
    id: organization._id,
    name: organization.organizationName,
    code: organization.organizationCode,
    status: organization.status,
    admin
  } });
});

exports.updateOrganization = asyncHandler(async (req, res) => {
  const organization = await Organization.findById(req.params.id);
  if (!organization) throw httpError(404, 'Organization not found');

  if (req.body.accessStartDate && req.body.accessEndDate && new Date(req.body.accessEndDate) < new Date(req.body.accessStartDate)) {
    throw httpError(400, 'Access end date cannot be before the start date');
  }
  const allowed = ['organizationName', 'organizationCode', 'email', 'phone', 'address', 'industry', 'status', 'accessStartDate', 'accessEndDate'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      if (key === 'accessStartDate' && req.body[key]) organization[key] = new Date(`${req.body[key]}T00:00:00.000Z`);
      else if (key === 'accessEndDate' && req.body[key]) organization[key] = new Date(`${req.body[key]}T23:59:59.999Z`);
      else organization[key] = req.body[key];
    }
  }
  await organization.save();
  await recordAdminAction({ organizationId: organization._id, performedBy: req.user._id, action: 'Organization updated', module: 'Organizations', entityId: organization._id, entityType: 'Organization', newValue: req.body });
  res.json({ organization });
});

exports.deleteOrganization = asyncHandler(async (req, res) => {
  const organization = await Organization.findById(req.params.id);
  if (!organization) throw httpError(404, 'Organization not found');

  await recordAdminAction({ organizationId: organization._id, performedBy: req.user._id, action: 'Organization deleted', module: 'Organizations', entityId: organization._id, entityType: 'Organization', newValue: organization.organizationName });

  const filter = { organizationId: organization._id };
  await Promise.all([
    User.deleteMany(filter), Intern.deleteMany(filter), InternshipOpening.deleteMany(filter),
    Application.deleteMany(filter), Task.deleteMany(filter), TaskSubmission.deleteMany(filter),
    Attendance.deleteMany(filter), VirtualId.deleteMany(filter), Certification.deleteMany(filter),
    Notification.deleteMany(filter)
  ]);
  await Organization.deleteOne({ _id: organization._id });
  res.json({ deleted: true, id: organization._id });
});

exports.deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: { $ne: 'SUPER_ADMIN' } });
  if (!user) throw httpError(404, 'User not found');
  await recordAdminAction({ organizationId: user.organizationId, performedBy: req.user._id, action: 'Platform user deleted', module: 'Platform Users', entityId: user._id, entityType: 'User', newValue: { role: user.role, email: user.email } });
  await Promise.all([
    User.deleteOne({ _id: user._id }),
    Intern.deleteMany({ userId: user._id }),
    Notification.deleteMany({ recipientId: user._id })
  ]);
  res.json({ deleted: true, id: user._id });
});

exports.getUsers = asyncHandler(async (req, res) => {
  const users = await User.find({ role: { $ne: 'SUPER_ADMIN' } })
    .select('-passwordHash')
    .populate('organizationId', 'organizationName organizationCode')
    .sort({ createdAt: -1 })
    .limit(500);
  res.json({ users });
});

exports.getAuditLogs = asyncHandler(async (req, res) => {
  const logs = await AuditLog.find()
    .populate('performedBy', 'fullName email')
    .sort({ createdAt: -1 })
    .limit(200);
  res.json({ logs });
});

exports.getSettings = asyncHandler(async (req, res) => {
  const settings = await PlatformSetting.find().lean();
  res.json({ settings: Object.fromEntries(settings.map((setting) => [setting.key, setting.value])) });
});

exports.updateSettings = asyncHandler(async (req, res) => {
  const allowed = ['twoFactorRequired', 'organizationRegistrations', 'systemNotifications'];
  const updates = allowed.filter((key) => typeof req.body[key] === 'boolean');
  await Promise.all(updates.map((key) => PlatformSetting.findOneAndUpdate(
    { key },
    { key, value: req.body[key] },
    { upsert: true, returnDocument: 'after', runValidators: true }
  )));
  const settings = await PlatformSetting.find().lean();
  res.json({ settings: Object.fromEntries(settings.map((setting) => [setting.key, setting.value])) });
});

exports.getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ recipientId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(20);
  res.json({ notifications });
});

exports.markNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipientId: req.user._id, isRead: false },
    { isRead: true, readAt: new Date() }
  );
  res.json({ updated: true });
});

exports.createAdmin = asyncHandler(async (req, res) => {
  const { organizationId, fullName, email, password, role = 'ORG_ADMIN' } = req.body;
  if (!organizationId || !fullName || !email) throw httpError(400, 'Organization, name, and email are required');
  if (!['ORG_ADMIN', 'MENTOR'].includes(role)) throw httpError(400, 'Invalid admin role');
  const organization = await Organization.findById(organizationId);
  if (!organization) throw httpError(404, 'Organization not found');
  const existing = await User.findOne({ organizationId: organization._id, email: String(email).trim().toLowerCase() });
  if (existing) throw httpError(409, 'A user with this email already exists in the organization');
  const user = await User.create({
    organizationId: organization._id,
    fullName: String(fullName).trim(),
    email: String(email).trim().toLowerCase(),
    passwordHash: await bcrypt.hash(password || 'Admin@123', 10),
    role
  });
  if (role === 'ORG_ADMIN' && !organization.primaryAdminId) {
    organization.primaryAdminId = user._id;
    await organization.save();
  }
  await recordAdminAction({ organizationId: organization._id, performedBy: req.user._id, action: 'Platform user created', module: 'Platform Users', entityId: user._id, entityType: 'User', newValue: { role, email: user.email } });
  res.status(201).json({ user: await User.findById(user._id).select('-passwordHash').populate('organizationId', 'organizationName organizationCode') });
});

exports.updateUserStatus = asyncHandler(async (req, res) => {
  if (!['ACTIVE', 'INACTIVE', 'BLOCKED'].includes(req.body.status)) {
    throw httpError(400, 'Invalid account status');
  }
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: { $ne: 'SUPER_ADMIN' } },
    { status: req.body.status },
    { returnDocument: 'after', runValidators: true }
  ).select('-passwordHash');
  if (!user) throw httpError(404, 'User not found');
  await recordAdminAction({ organizationId: user.organizationId, performedBy: req.user._id, action: 'User status updated', module: 'Platform Users', entityId: user._id, entityType: 'User', newValue: req.body.status });
  res.json({ user });
});
