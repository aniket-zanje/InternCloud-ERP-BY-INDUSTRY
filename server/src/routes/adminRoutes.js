const router = require('express').Router();
const { protect, requireSuperAdmin } = require('../middleware/auth');
const admin = require('../controllers/adminController');

router.use(protect, requireSuperAdmin);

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
