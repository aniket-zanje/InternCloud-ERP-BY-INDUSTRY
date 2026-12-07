const router=require('express').Router();
const {protect}=require('../middleware/authMiddleware');
const mentor=require('../controllers/mentorController');
router.use(protect);
router.get('/interns',mentor.getInterns);
router.get('/interns/:internId',mentor.getInternDetail);
module.exports=router;
