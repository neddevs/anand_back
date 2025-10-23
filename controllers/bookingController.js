const PoojaBooking = require('../models/PoojaBooking');
const emailService = require('../services/emailService');
const { validationResult } = require('express-validator');

// @desc    Create a new pooja booking
// @route   POST /api/bookings
// @access  Public
const createBooking = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      devoteeName,
      email,
      phone,
      poojaType,
      temple,
      poojaDate,
      poojaTime,
      specialRequests
    } = req.body;

    // Check if the date is not in the past
    const bookingDate = new Date(poojaDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (bookingDate < today) {
      return res.status(400).json({
        success: false,
        message: 'Booking date cannot be in the past'
      });
    }

    // Create new booking
    const booking = new PoojaBooking({
      devoteeName,
      email,
      phone,
      poojaType,
      temple,
      poojaDate: bookingDate,
      poojaTime,
      specialRequests: specialRequests || ''
    });

    // Save booking to database
    const savedBooking = await booking.save();

    // Send confirmation email
    try {
      const emailResult = await emailService.sendPoojaBookingConfirmation({
        devoteeName,
        email,
        poojaType,
        temple,
        poojaDate: bookingDate,
        poojaTime,
        specialRequests
      });

      // Update booking with email status
      savedBooking.emailSent = true;
      savedBooking.emailSentAt = new Date();
      await savedBooking.save();

      // Send admin notification (don't wait for it)
      emailService.sendAdminNotification({
        devoteeName,
        email,
        poojaType,
        temple,
        poojaDate: bookingDate,
        poojaTime
      }).catch(err => {
        console.error('Admin notification failed:', err);
      });

      res.status(201).json({
        success: true,
        message: 'Pooja booking created successfully and confirmation email sent',
        data: {
          bookingId: savedBooking.bookingId,
          devoteeName: savedBooking.devoteeName,
          email: savedBooking.email,
          poojaType: savedBooking.poojaTypeName,
          temple: savedBooking.templeName,
          poojaDate: savedBooking.formattedDate,
          poojaTime: savedBooking.formattedTime,
          amount: savedBooking.amount,
          currency: savedBooking.currency,
          status: savedBooking.status,
          emailSent: savedBooking.emailSent,
          previewUrl: emailResult.previewUrl // For development
        }
      });

    } catch (emailError) {
      console.error('Email sending failed:', emailError);
      
      // Still return success but note email issue
      res.status(201).json({
        success: true,
        message: 'Pooja booking created successfully, but email notification failed',
        data: {
          bookingId: savedBooking.bookingId,
          devoteeName: savedBooking.devoteeName,
          email: savedBooking.email,
          poojaType: savedBooking.poojaTypeName,
          temple: savedBooking.templeName,
          poojaDate: savedBooking.formattedDate,
          poojaTime: savedBooking.formattedTime,
          amount: savedBooking.amount,
          currency: savedBooking.currency,
          status: savedBooking.status,
          emailSent: false,
          emailError: 'Failed to send confirmation email'
        }
      });
    }

  } catch (error) {
    console.error('Booking creation error:', error);
    
    // Handle duplicate booking ID error
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Booking ID already exists. Please try again.'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }
};

// @desc    Get booking by ID
// @route   GET /api/bookings/:bookingId
// @access  Public
const getBookingById = async (req, res) => {
  try {
    const { bookingId } = req.params;

    const booking = await PoojaBooking.findOne({ bookingId: bookingId.toUpperCase() });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    res.json({
      success: true,
      data: {
        bookingId: booking.bookingId,
        devoteeName: booking.devoteeName,
        email: booking.email,
        phone: booking.phone,
        poojaType: booking.poojaTypeName,
        temple: booking.templeName,
        poojaDate: booking.formattedDate,
        poojaTime: booking.formattedTime,
        specialRequests: booking.specialRequests,
        amount: booking.amount,
        currency: booking.currency,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        liveStreamLink: booking.liveStreamLink,
        emailSent: booking.emailSent,
        createdAt: booking.createdAt
      }
    });

  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Get bookings by email
// @route   GET /api/bookings/email/:email
// @access  Public
const getBookingsByEmail = async (req, res) => {
  try {
    const { email } = req.params;

    const bookings = await PoojaBooking.find({ email: email.toLowerCase() })
      .sort({ createdAt: -1 })
      .limit(10);

    const formattedBookings = bookings.map(booking => ({
      bookingId: booking.bookingId,
      devoteeName: booking.devoteeName,
      poojaType: booking.poojaTypeName,
      temple: booking.templeName,
      poojaDate: booking.formattedDate,
      poojaTime: booking.formattedTime,
      amount: booking.amount,
      currency: booking.currency,
      status: booking.status,
      paymentStatus: booking.paymentStatus,
      createdAt: booking.createdAt
    }));

    res.json({
      success: true,
      data: formattedBookings
    });

  } catch (error) {
    console.error('Get bookings by email error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Update booking status
// @route   PUT /api/bookings/:bookingId/status
// @access  Private (Admin only)
const updateBookingStatus = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { status, liveStreamLink, liveStreamPassword, notes } = req.body;

    const booking = await PoojaBooking.findOne({ bookingId: bookingId.toUpperCase() });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Update fields
    if (status) booking.status = status;
    if (liveStreamLink) booking.liveStreamLink = liveStreamLink;
    if (liveStreamPassword) booking.liveStreamPassword = liveStreamPassword;
    if (notes) booking.notes = notes;

    await booking.save();

    res.json({
      success: true,
      message: 'Booking updated successfully',
      data: {
        bookingId: booking.bookingId,
        status: booking.status,
        liveStreamLink: booking.liveStreamLink,
        updatedAt: booking.updatedAt
      }
    });

  } catch (error) {
    console.error('Update booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Get all bookings (Admin)
// @route   GET /api/bookings
// @access  Private (Admin only)
const getAllBookings = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = {};
    
    // Add filters if provided
    if (req.query.status) filter.status = req.query.status;
    if (req.query.poojaType) filter.poojaType = req.query.poojaType;
    if (req.query.temple) filter.temple = req.query.temple;
    if (req.query.dateFrom || req.query.dateTo) {
      filter.poojaDate = {};
      if (req.query.dateFrom) filter.poojaDate.$gte = new Date(req.query.dateFrom);
      if (req.query.dateTo) filter.poojaDate.$lte = new Date(req.query.dateTo);
    }

    const bookings = await PoojaBooking.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await PoojaBooking.countDocuments(filter);

    const formattedBookings = bookings.map(booking => ({
      bookingId: booking.bookingId,
      devoteeName: booking.devoteeName,
      email: booking.email,
      phone: booking.phone,
      poojaType: booking.poojaTypeName,
      temple: booking.templeName,
      poojaDate: booking.formattedDate,
      poojaTime: booking.formattedTime,
      amount: booking.amount,
      currency: booking.currency,
      status: booking.status,
      paymentStatus: booking.paymentStatus,
      emailSent: booking.emailSent,
      createdAt: booking.createdAt
    }));

    res.json({
      success: true,
      data: formattedBookings,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalBookings: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });

  } catch (error) {
    console.error('Get all bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Get booking statistics
// @route   GET /api/bookings/stats
// @access  Private (Admin only)
const getBookingStats = async (req, res) => {
  try {
    const stats = await PoojaBooking.aggregate([
      {
        $group: {
          _id: null,
          totalBookings: { $sum: 1 },
          totalRevenue: { $sum: '$amount' },
          confirmedBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] }
          },
          completedBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          }
        }
      }
    ]);

    const poojaTypeStats = await PoojaBooking.aggregate([
      {
        $group: {
          _id: '$poojaType',
          count: { $sum: 1 },
          revenue: { $sum: '$amount' }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const templeStats = await PoojaBooking.aggregate([
      {
        $group: {
          _id: '$temple',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    res.json({
      success: true,
      data: {
        overview: stats[0] || {
          totalBookings: 0,
          totalRevenue: 0,
          confirmedBookings: 0,
          completedBookings: 0
        },
        poojaTypeStats,
        templeStats
      }
    });

  } catch (error) {
    console.error('Get booking stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

module.exports = {
  createBooking,
  getBookingById,
  getBookingsByEmail,
  updateBookingStatus,
  getAllBookings,
  getBookingStats
};

