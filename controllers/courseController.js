const Course = require('../models/Course');
const Module = require('../models/Module');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');

/**
 * @desc    Create a new course
 * @route   POST /api/courses
 * @access  Private/Admin
 */
exports.createCourse = async (req, res) => {
  try {
    // The user ID is attached by the 'protect' middleware
    req.body.createdBy = req.user.id;

    const course = await Course.create(req.body);

    res.status(201).json({
      success: true,
      message: 'Course created successfully.',
      data: course,
    });
  } catch (error) {
    console.error('Create course error:', error);
    // Handle potential duplicate title error
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'A course with this title already exists.' });
    }
    res.status(400).json({ success: false, message: 'Error creating course', error: error.message });
  }
};

/**
 * @desc    Get all courses for the admin panel
 * @route   GET /api/courses
 * @access  Private/Admin
 */
exports.getAllCoursesForAdmin = async (req, res) => {
  try {
    // Find all courses and sort by most recently created
    const courses = await Course.find({}).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: courses.length,
      data: courses,
    });
  } catch (error) {
    console.error('Get all courses for admin error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

/**
 * @desc    Get a single course by ID for the admin panel (with full details)
 * @route   GET /api/courses/:id
 * @access  Private/Admin
 */
exports.getCourseByIdForAdmin = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id).populate({
      path: 'modules',
      populate: {
        path: 'lessons',
        model: 'Lesson'
      }
    });

    if (!course) {
      return res.status(404).json({ success: false, message: `Course not found with id of ${req.params.id}` });
    }

    res.status(200).json({
      success: true,
      data: course,
    });
  } catch (error) {
    console.error('Get course by ID for admin error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};