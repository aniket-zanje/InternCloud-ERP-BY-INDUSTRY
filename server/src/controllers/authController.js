
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const User = require('../models/User');
const Organization = require('../models/Organization');

const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Role-based dashboard routes
const getDashboardRoute = (role) => {
  const dashboards = {
    INTERN: '/intern-dashboard',
    MENTOR: '/mentor-dashboard',
    ORG_ADMIN: '/organization-dashboard',
    SUPER_ADMIN: '/super-admin-dashboard',
    CANDIDATE: '/candidate-dashboard'
  };

  return dashboards[role] || null;
};

// Generate JWT using the permanent secret from .env
const signToken = (user) => {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 64) {
    throw new Error(
      'JWT_SECRET is missing or too weak. Check server/.env'
    );
  }

  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role
    },
    secret,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    }
  );
};

// Return only safe user information
const publicUser = (user) => ({
  id: String(user._id),
  fullName: user.fullName,
  email: user.email,
  role: user.role
});

// Check whether the user's organization is active
const checkOrganization = async (user) => {
  if (!user.organizationId) {
    return;
  }

  const organization = await Organization.findById(
    user.organizationId
  ).select('status');

  if (!organization || organization.status !== 'ACTIVE') {
    throw httpError(
      403,
      'Your organization is not active'
    );
  }
};

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '')
    .trim()
    .toLowerCase();

  const password = String(req.body.password || '');

  const organizationCode = String(
    req.body.organizationCode || ''
  ).trim();

  // 1. Validate required fields
  if (!email || !password) {
    throw httpError(
      400,
      'Email and password are required'
    );
  }

  // 2. Find users with this email
  let candidates = await User.find({ email });

  if (!candidates.length) {
    throw httpError(401, 'Invalid email or password');
  }

  // 3. Filter users by organization code if supplied
  if (organizationCode) {
    const organization = await Organization.findOne({
      organizationCode: new RegExp(
        `^${escapeRegex(organizationCode)}$`,
        'i'
      )
    }).select('_id');

    candidates = organization
      ? candidates.filter(
          (user) =>
            String(user.organizationId) ===
            String(organization._id)
        )
      : [];
  }

  if (!candidates.length) {
    throw httpError(401, 'Invalid email or password');
  }

  // 4. Verify password
  const matchingUsers = [];

  for (const user of candidates) {
    if (
      user.passwordHash &&
      await bcrypt.compare(password, user.passwordHash)
    ) {
      matchingUsers.push(user);
    }
  }

<<<<<<< HEAD
  if (!matchingUsers.length) {
    throw httpError(401, 'Invalid email or password');
=======
  const user = matches[0];
  if (user.status !== 'ACTIVE') throw httpError(403, 'Your account is inactive or blocked. Contact your organization.');

  if (user.organizationId) {
    const org = await Organization.findById(user.organizationId).select('status accessStartDate accessEndDate');
    if (!org || org.status !== 'ACTIVE') throw httpError(403, 'Your organization is not active');
    const now = new Date();
    if (org.accessStartDate && now < org.accessStartDate) {
      throw httpError(403, 'Organization access has not started yet');
    }
    if (org.accessEndDate && now > org.accessEndDate) {
      throw httpError(403, 'Organization access period has expired');
    }
>>>>>>> d7548f2 (DONE PROPER SIGN IN & FIXED ALL SUPER ADMIN ISSUES)
  }

  // 5. Ask for organization code if multiple accounts match
  if (matchingUsers.length > 1) {
    throw httpError(
      400,
      'Please enter your organization code',
      'ORG_REQUIRED'
    );
  }

  const user = matchingUsers[0];

  // 6. Check user account status
  if (user.status !== 'ACTIVE') {
    throw httpError(
      403,
      'Your account is inactive or blocked'
    );
  }

  // 7. Check organization status
  await checkOrganization(user);

  // 8. Get dashboard from database role
  const dashboard = getDashboardRoute(user.role);

  if (!dashboard) {
    throw httpError(
      403,
      'Your role does not have dashboard access'
    );
  }

  // 9. Update last login
  await User.updateOne(
    { _id: user._id },
    { $set: { lastLogin: new Date() } }
  );

  // 10. Generate JWT
  const token = signToken(user);

  // 11. Send response
  res.status(200).json({
    success: true,
    message: 'Login successful',
    token,
    user: publicUser(user),
    dashboard
  });
});

// GET /api/auth/me
// This route must use authentication middleware
exports.me = asyncHandler(async (req, res) => {
  const user = req.user;

  if (!user) {
    throw httpError(401, 'Authentication required');
  }

  // Recheck account status
  if (user.status !== 'ACTIVE') {
    throw httpError(403, 'Your account is inactive or blocked');
  }

  // Recheck organization status
  await checkOrganization(user);

  const dashboard = getDashboardRoute(user.role);

  if (!dashboard) {
    throw httpError(403, 'Invalid user role');
  }

  res.status(200).json({
    success: true,
    user: publicUser(user),
    dashboard
  });
});
