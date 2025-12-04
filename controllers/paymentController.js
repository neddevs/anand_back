const Razorpay = require('razorpay');
const crypto = require('crypto');
const PoojaBooking = require('../models/PoojaBooking');
const Order = require('../models/Order'); // <-- Import the Order model
const emailService = require('../services/emailService');
const User = require('../models/User');

// Initialize Razorpay client from environment variables
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

/**
 * @desc    Create a generic Razorpay order for any entity (Booking or Store Order)
 * @route   POST /api/payment/create-order
 * @access  Private
 */
const createOrder = async (req, res) => {
  try {
    // --- MODIFIED: Accept generic entity details ---
    const { amount, currency = 'INR', entityId, entityType } = req.body;

    if (!amount || !entityId || !entityType) {
      return res.status(400).json({ success: false, message: 'Amount, entityId, and entityType are required.' });
    }
    // ---------------------------------------------

    const options = {
      amount: Math.round(amount * 100), // Amount in paise
      currency,
      receipt: `receipt_${entityType}_${entityId}`, // e.g., receipt_booking_PB123 or receipt_order_60c...
      notes: {
        entityId,   // Can be bookingId or the MongoDB _id of a store order
        entityType, // A string: 'booking' or 'order'
        userId: req.user.id
      }
    };

    const order = await razorpay.orders.create(options);

    if (!order) {
      return res.status(500).json({ success: false, message: 'Error creating Razorpay order.' });
    }

    res.status(200).json({
      success: true,
      data: order,
    });

  } catch (error) {
    console.error('Razorpay order creation error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error during order creation' });
  }
};

/**
 * @desc    Verify a generic payment and confirm the associated entity
 * @route   POST /api/payment/verify-payment
 * @access  Private
 */
const verifyPayment = async (req, res) => {
  try {
    // --- MODIFIED: Accept generic entity details ---
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, entityId, entityType } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !entityId || !entityType) {
      return res.status(400).json({ success: false, message: 'Missing required payment details for verification.' });
    }
    // ---------------------------------------------

    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      // SIGNATURE IS INVALID
      return res.status(400).json({ success: false, message: 'Payment verification failed. Invalid signature.' });
    }

    // --- SIGNATURE IS VALID ---
    // Now, update the correct entity based on entityType

    if (entityType === 'booking') {
      const booking = await PoojaBooking.findOne({ bookingId: entityId.toUpperCase() });
      if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });

      booking.paymentStatus = 'paid';
      booking.status = 'confirmed';
      booking.paymentDetails = {
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        paidAt: new Date()
      };
      await booking.save();

      // Send Pooja Booking confirmation email
      try {
        await emailService.sendPoojaBookingConfirmation({ ...booking.toObject(), poojaType: booking.poojaTypeName, temple: booking.templeName });
        booking.emailSent = true;
        await booking.save();
      } catch (emailError) {
        console.error(`Failed to send email for booking ${entityId}:`, emailError);
      }

    } else if (entityType === 'order') {
      const order = await Order.findById(entityId);
      if (!order) return res.status(404).json({ success: false, message: 'Store order not found.' });

      order.paymentStatus = 'paid';
      // The orderStatus remains 'Processing' until an admin ships it
      order.paymentDetails = {
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
      };
      await order.save();

      try {
        // fetch user's details for the email.
        const orderUser = await User.findById(order.user);
        // Pass the full order object and the user object to the email service
        await emailService.sendStoreOrderConfirmation({ ...order.toObject(), user: orderUser.toObject() });
      } catch (emailError) {
        console.error(`Failed to send email for store order ${entityId}:`, emailError);
      }

    } else {
      return res.status(400).json({ success: false, message: 'Invalid entity type for payment verification.' });
    }

    res.status(200).json({
      success: true,
      message: 'Payment verified successfully.',
      data: {
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id
      }
    });

  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error during payment verification' });
  }
};

module.exports = {
  createOrder,
  verifyPayment,
};