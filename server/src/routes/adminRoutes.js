const router = require('express').Router();
const { protect, requireSuperAdmin, requireOrgAdmin } = require('../middleware/auth');
const admin = require('../controllers/adminController');
const organizationAdmin = require('../controllers/organizationAdminController');

router.use(protect);
router.get('/organization-profile', requireOrgAdmin, admin.getOrganizationProfile);
router.get('/organization/dashboard', requireOrgAdmin, organizationAdmin.getDashboard);
router.get('/organization/openings', requireOrgAdmin, organizationAdmin.getOpenings);
router.post('/organization/openings', requireOrgAdmin, organizationAdmin.createOpening);
router.put('/organization/openings/:openingId', requireOrgAdmin, organizationAdmin.updateOpening);
router.delete('/organization/openings/:openingId', requireOrgAdmin, organizationAdmin.deleteOpening);
router.get('/organization/applications', requireOrgAdmin, organizationAdmin.getApplications);
router.put('/organization/applications/:applicationId/status', requireOrgAdmin, organizationAdmin.updateApplicationStatus);
router.get('/organization/active-applicants', requireOrgAdmin, organizationAdmin.getActiveApplicants);
router.post('/organization/applications/:applicationId/credentials', requireOrgAdmin, organizationAdmin.getApplicantCredentials);
router.get('/organization/announcements', requireOrgAdmin, organizationAdmin.getAnnouncements);
router.post('/organization/announcements', requireOrgAdmin, organizationAdmin.createAnnouncement);

router.use(requireSuperAdmin);

router.get('/overview', admin.getOverview);
router.get('/organizations', admin.getOrganizations);
router.post('/organizations', admin.createOrganization);
router.put('/organizations/:id', admin.updateOrganization);
router.delete('/organizations/:id', admin.deleteOrganization);
router.get('/users', admin.getUsers);
router.post('/users', admin.createAdmin);
router.put('/users/:id/status', admin.updateUserStatus);
router.delete('/users/:id', admin.deleteUser);
router.get('/notifications', admin.getNotifications);
router.put('/notifications/read', admin.markNotificationsRead);
router.get('/audit', admin.getAuditLogs);
router.get('/settings', admin.getSettings);
router.put('/settings', admin.updateSettings);

module.exports = router;
