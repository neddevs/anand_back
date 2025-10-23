const express = require('express');
const { body } = require('express-validator');
const {
  createBooking,
  getBookingById,
  getBookingsByEmail,
  updateBookingStatus,
  getAllBookings,
  getBookingStats
} = require('../controllers/bookingController');
const { protect: auth } = require('../middleware/auth');

const router = express.Router();

// Validation middleware for booking creation
const bookingValidation = [
  body('devoteeName')
    .trim()
    .notEmpty()
    .withMessage('Devotee name is required')
    .isLength({ max: 100 })
    .withMessage('Devotee name cannot be more than 100 characters'),
  
  body('email')
    .isEmail()
    .withMessage('Please enter a valid email address')
    .normalizeEmail(),
  
  body('phone')
    .matches(/^[\+]?[1-9][\d]{0,15}$/)
    .withMessage('Please enter a valid phone number'),
  
  body('poojaType')
    .isIn(['daily', 'special', 'festival', 'remedial', 'house-warming', 'success'])
    .withMessage('Please select a valid pooja type'),
  
  body('temple')
    .trim()
    .notEmpty()
    .withMessage('Please select a temple'),
  
  body('poojaDate')
    .isISO8601()
    .withMessage('Please enter a valid date')
    .custom((value) => {
      const bookingDate = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (bookingDate < today) {
        throw new Error('Booking date cannot be in the past');
      }
      
      return true;
    }),
  
  body('poojaTime')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Please enter a valid time format (HH:MM)'),
  
  body('specialRequests')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Special requests cannot be more than 500 characters')
];

// @route   POST /api/bookings
// @desc    Create a new pooja booking
// @access  Public
router.post('/', bookingValidation, createBooking);

// @route   GET /api/bookings/:bookingId
// @desc    Get booking by ID
// @access  Public
router.get('/:bookingId', getBookingById);

// @route   GET /api/bookings/email/:email
// @desc    Get bookings by email
// @access  Public
router.get('/email/:email', getBookingsByEmail);

// @route   PUT /api/bookings/:bookingId/status
// @desc    Update booking status (Admin only)
// @access  Private
router.put('/:bookingId/status', auth, updateBookingStatus);

// @route   GET /api/bookings
// @desc    Get all bookings (Admin only)
// @access  Private
router.get('/', auth, getAllBookings);

// @route   GET /api/bookings/stats
// @desc    Get booking statistics (Admin only)
// @access  Private
router.get('/stats', auth, getBookingStats);

module.exports = router;
