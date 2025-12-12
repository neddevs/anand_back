const Razorpay = require('razorpay');
const crypto = require('crypto');
const PoojaBooking = require('../models/PoojaBooking');
const Order = require('../models/Order');
const User = require('../models/User');
const emailService = require('../services/emailService');
const subscriptionPlans = require('../config/subscriptions');

// Initialize Razorpay client from environment variables
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

/**
 * @desc    Create a generic Razorpay order for any entity
 * @route   POST /api/payment/create-order
 * @access  Private
 */
const createOrder = async (req, res) => {
  try {
    const { amount, currency = 'INR', entityId, entityType } = req.body;
    let orderAmount = amount; // Default amount from request

    if (!entityId || !entityType) {
      return res.status(400).json({ success: false, message: 'entityId and entityType are required.' });
    }

    // For subscriptions, get the price from the secure config file, not the request body
    if (entityType === 'subscription') {
      const plan = subscriptionPlans[entityId]; // entityId here is 'plus' or 'premium'
      if (!plan) {
        return res.status(404).json({ success: false, message: 'Subscription plan not found.' });
      }
      orderAmount = plan.price;
    }

    if (!orderAmount || orderAmount <= 0) {
        return res.status(400).json({ success: false, message: 'A valid amount is required.' });
    }

    const options = {
      amount: Math.round(orderAmount * 100), // Amount in paise
      currency,
      receipt: `receipt_${entityType}_${entityId}_${Date.now()}`,
      notes: {
        entityId,
        entityType,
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
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, entityId, entityType } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !entityId || !entityType) {
      return res.status(400).json({ success: false, message: 'Missing required payment details for verification.' });
    }

    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Payment verification failed. Invalid signature.' });
    }

    // --- Signature is valid ---
    // Update the correct entity based on entityType

    if (entityType === 'booking') {
      const booking = await PoojaBooking.findOne({ bookingId: entityId.toUpperCase() });
      if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });

      booking.paymentStatus = 'paid';
      booking.status = 'confirmed';
      booking.paymentDetails = { orderId: razorpay_order_id, paymentId: razorpay_payment_id, paidAt: new Date() };
      await booking.save();

      // Send Pooja Booking confirmation email
      emailService.sendPoojaBookingConfirmation(booking.toObject()).catch(emailError => {
        console.error(`Failed to send email for booking ${entityId}:`, emailError);
      });

    } else if (entityType === 'order') {
      const order = await Order.findById(entityId);
      if (!order) return res.status(404).json({ success: false, message: 'Store order not found.' });

      order.paymentStatus = 'paid';
      order.paymentDetails = { orderId: razorpay_order_id, paymentId: razorpay_payment_id };
      await order.save();

      // Send Store Order confirmation email
      const orderUser = await User.findById(order.user);
      emailService.sendStoreOrderConfirmation({ ...order.toObject(), user: orderUser.toObject() }).catch(emailError => {
        console.error(`Failed to send email for store order ${entityId}:`, emailError);
      });

    } else if (entityType === 'subscription') {
      const plan = subscriptionPlans[entityId]; // entityId is 'plus' or 'premium'
      if (!plan) return res.status(404).json({ success: false, message: 'Subscription plan not found.' });
      
      const user = await User.findById(req.user.id);
      user.subscription.tier = entityId;
      user.subscription.status = 'active';

      if (plan.durationMonths) {
        const expiryDate = new Date();
        expiryDate.setMonth(expiryDate.getMonth() + plan.durationMonths);
        user.subscription.expiresAt = expiryDate;
      } else {
        user.subscription.expiresAt = null; // Lifetime for Premium
      }
      await user.save();
      
      // Send a subscription confirmation email
      emailService.sendSubscriptionConfirmation({ user: user.toObject(), plan }).catch(emailError => {
        console.error(`Failed to send subscription email for user ${user.email}:`, emailError);
      });

    } else {
      return res.status(400).json({ success: false, message: 'Invalid entity type for payment verification.' });
    }

    res.status(200).json({
      success: true,
      message: 'Payment verified successfully.',
      data: { orderId: razorpay_order_id, paymentId: razorpay_payment_id }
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