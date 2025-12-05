const express = require('express');
const router = express.Router();

const {
  createCourse,
  getAllCoursesForAdmin,
  getCourseByIdForAdmin,
  updateCourse,
  deleteCourse,
  addModuleToCourse,      
  updateModule,           
  deleteModule            
} = require('../controllers/courseController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));

router.route('/')
  .post(createCourse)
  .get(getAllCoursesForAdmin);

router.route('/:id')
  .get(getCourseByIdForAdmin)
  .put(updateCourse)
  .delete(deleteCourse);

router.route('/:courseId/modules')
  .post(addModuleToCourse);

router.route('/modules/:moduleId')
  .put(updateModule)
  .delete(deleteModule);

module.exports = router;