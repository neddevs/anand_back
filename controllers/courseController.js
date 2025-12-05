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