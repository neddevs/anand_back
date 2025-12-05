const express = require('express');
const router = express.Router();

const {
  // Admin functions
  createCourse,
  getAllCoursesForAdmin,
  getCourseByIdForAdmin,
  updateCourse,
  deleteCourse,
  addModuleToCourse,
  updateModule,
  deleteModule,
  addLessonToModule,
  updateLesson,
  deleteLesson,

  // Public functions
  getAllPublishedCourses,
  getPublicCourseDetails

} = require('../controllers/courseController');

const { protect, authorize } = require('../middleware/auth');


// --- PUBLIC ROUTES ---
// These routes are accessible to anyone. They are defined BEFORE any protected middleware.
router.get('/public', getAllPublishedCourses);
router.get('/public/:id', getPublicCourseDetails);


// --- ADMIN-ONLY ROUTES ---
// The middleware below applies to all routes defined AFTER this point.
// Any request to a route below this line must be from a logged-in admin.
router.use(protect, authorize('admin'));

// Course Management Routes
router.route('/')
  .post(createCourse)
  .get(getAllCoursesForAdmin);

router.route('/:id')
  .get(getCourseByIdForAdmin)
  .put(updateCourse)
  .delete(deleteCourse);

// Module Management Routes
router.route('/:courseId/modules')
  .post(addModuleToCourse);

router.route('/modules/:moduleId')
  .put(updateModule)
  .delete(deleteModule);

// Lesson Management Routes
router.route('/modules/:moduleId/lessons')
  .post(addLessonToModule);
  
router.route('/lessons/:lessonId')
  .put(updateLesson)
  .delete(deleteLesson);


module.exports = router;