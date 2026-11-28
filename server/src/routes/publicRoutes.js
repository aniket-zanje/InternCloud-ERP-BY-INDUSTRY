const router = require('express').Router();
const { protect } = require('../middleware/auth');
const publicController = require('../controllers/publicController');

router.get('/verify/:number', publicController.verifyVirtualId);
router.get('/companies', publicController.getCompanies);
router.get('/domains', publicController.getDomains);
router.get('/internships', publicController.getInternships);
router.get('/internships/:id', publicController.getInternship);
router.post('/internships/:id/apply', protect, publicController.applyToInternship);

module.exports = router;
