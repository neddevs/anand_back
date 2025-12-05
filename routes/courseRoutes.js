const express = require('express');
const router = express.Router();

const {
  createCourse,
  getAllCoursesForAdmin,
  getCourseByIdForAdmin,
  updateCourse,           
  deleteCourse            
} = require('../controllers/courseController');

const { protect, authorize } = require('../middleware/auth'); // Your existing auth middleware

// We apply the admin authorization to the entire router for course management.
// Any route defined in this file will now require the user to be a logged-in admin.
router.use(protect, authorize('admin'));

// Route for /api/courses
router.route('/')
  .post(createCourse)
  .get(getAllCoursesForAdmin);

// Route for /api/courses/:id
router.route('/:id')
  .get(getCourseByIdForAdmin)
  .put(updateCourse)      
  .delete(deleteCourse);  

module.exports = router;