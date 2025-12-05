const express = require('express');
const router = express.Router();

const { createCourse } = require('../controllers/courseController');
const { protect, authorize } = require('../middleware/auth'); // Your existing auth middleware

// We apply the admin authorization to the entire router for course management.
// Any route defined in this file will now require the user to be a logged-in admin.
router.use(protect, authorize('admin'));

router.route('/')
  .post(createCourse);

module.exports = router;