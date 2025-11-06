const Razorpay = require('razorpay');
const crypto = require('crypto');
const PoojaBooking = require('../models/PoojaBooking'); // We'll need this later

// Initialize Razorpay client
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

/**
 * @desc    Create a new Razorpay order
 * @route   POST /api/payment/create-order
 * @access  Private
 */
exports.createOrder = async (req, res) => {
  try {
    const { amount, currency = 'INR', bookingId } = req.body;

    if (!amount || !bookingId) {
      return res.status(400).json({ success: false, message: 'Amount and bookingId are required.' });
    }

    const options = {
      amount: amount * 100, // Amount in the smallest currency unit (paise)
      currency,
      receipt: `receipt_booking_${bookingId}`, // A unique receipt ID
      notes: {
        bookingId: bookingId,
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
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

/**
 * @desc    Verify the payment signature
 * @route   POST /api/payment/verify-payment
 * @access  Private
 */
exports.verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !bookingId) {
      return res.status(400).json({ success: false, message: 'Missing payment details.' });
    }

    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    if (expectedSignature === razorpay_signature) {
      // Signature is valid. Payment is successful.
      // Now, update DB
      const booking = await PoojaBooking.findOne({ bookingId: bookingId.toUpperCase() });
      if (booking) {
        booking.paymentStatus = 'paid';
        booking.paymentDetails = {
          orderId: razorpay_order_id,
          paymentId: razorpay_payment_id,
          signature: razorpay_signature,
          method: 'razorpay'
        };
        await booking.save();
      }

      res.status(200).json({
        success: true,
        message: 'Payment verified successfully.',
        data: {
          orderId: razorpay_order_id,
          paymentId: razorpay_payment_id
        }
      });
    } else {
      // Signature is invalid
      res.status(400).json({ success: false, message: 'Payment verification failed. Invalid signature.' });
    }
  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};