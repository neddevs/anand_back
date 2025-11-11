const Razorpay = require('razorpay');
const crypto = require('crypto');
const PoojaBooking = require('../models/PoojaBooking');
const emailService = require('../services/emailService'); // Import the email service

// Initialize Razorpay client from environment variables
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

/**
 * @desc    Create a new Razorpay order for a booking
 * @route   POST /api/payment/create-order
 * @access  Private
 */
const createOrder = async (req, res) => {
  try {
    const { amount, currency = 'INR', bookingId } = req.body;

    if (!amount || !bookingId) {
      return res.status(400).json({ success: false, message: 'Amount and bookingId are required.' });
    }

    // Razorpay requires the amount in the smallest currency unit (e.g., paise for INR)
    const options = {
      amount: Math.round(amount * 100),
      currency,
      receipt: `receipt_booking_${bookingId}`, // A unique receipt ID for your reference
      notes: {
        bookingId: bookingId,
        userId: req.user.id // Associate the order with the logged-in user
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
 * @desc    Verify the payment signature from Razorpay and confirm the booking
 * @route   POST /api/payment/verify-payment
 * @access  Private
 */
const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !bookingId) {
        return res.status(400).json({ success: false, message: 'Missing required payment details for verification.' });
    }

    // The body for HMAC signature is a combination of order_id and payment_id
    const body = razorpay_order_id + "|" + razorpay_payment_id;

    // Create the expected signature using your Razorpay Key Secret
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    // Compare the signature from Razorpay with the one you generated
    if (expectedSignature === razorpay_signature) {
      // SIGNATURE IS VALID - Payment is successful and authentic.

      // Find the booking in your database to update its status
      const booking = await PoojaBooking.findOne({ bookingId: bookingId.toUpperCase() });

      if (!booking) {
        return res.status(404).json({ success: false, message: 'Booking not found for this payment.' });
      }

      // Update the booking details
      booking.paymentStatus = 'paid';
      booking.status = 'confirmed'; // You can also update the main status
      booking.paymentDetails = {
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
        method: 'razorpay',
        paidAt: new Date()
      };
      
      await booking.save();
      
      // --- Send Confirmation Email AFTER Successful Payment ---
      try {
        await emailService.sendPoojaBookingConfirmation({
          devoteeName: booking.devoteeName,
          email: booking.email,
          poojaType: booking.poojaTypeName, // Use virtual property for the display name
          temple: booking.templeName,       // Use virtual property
          poojaDate: booking.poojaDate,
          poojaTime: booking.poojaTime,
          specialRequests: booking.specialRequests,
          bookingId: booking.bookingId
        });
        
        booking.emailSent = true;
        await booking.save();
        
      } catch (emailError) {
        // Do not fail the entire request if the email fails. Just log it.
        console.error(`Failed to send confirmation email for booking ${bookingId} after payment:`, emailError);
      }
      // --------------------------------------------------------

      res.status(200).json({
        success: true,
        message: 'Payment verified successfully and booking confirmed.',
        data: {
            orderId: razorpay_order_id,
            paymentId: razorpay_payment_id
        }
      });

    } else {
      // SIGNATURE IS INVALID - Potential tampering or failed payment.
      res.status(400).json({ success: false, message: 'Payment verification failed. Invalid signature.' });
    }
  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error during payment verification' });
  }
};


module.exports = {
  createOrder,
  verifyPayment,
};