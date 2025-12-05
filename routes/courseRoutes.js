const express = require('express');
const router = express.Router();

const {
  // Course functions
  createCourse,
  getAllCoursesForAdmin,
  getCourseByIdForAdmin,
  updateCourse,
  deleteCourse,
  // Module functions
  addModuleToCourse,
  updateModule,
  deleteModule,
  // Lesson functions
  addLessonToModule,      
  updateLesson,           
  deleteLesson            
} = require('../controllers/courseController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));

// --- Course Routes ---
router.route('/')
  .post(createCourse)
  .get(getAllCoursesForAdmin);

router.route('/:id')
  .get(getCourseByIdForAdmin)
  .put(updateCourse)
  .delete(deleteCourse);

// --- Module Routes ---
router.route('/:courseId/modules')
  .post(addModuleToCourse);

router.route('/modules/:moduleId')
  .put(updateModule)
  .delete(deleteModule);

// --- LESSON ROUTES ---
router.route('/modules/:moduleId/lessons')
  .post(addLessonToModule);

router.route('/lessons/:lessonId')
  .put(updateLesson)
  .delete(deleteLesson);

module.exports = router;