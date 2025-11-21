const sgMail = require('@sendgrid/mail');

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

/**
 * Creates the HTML and text content for a booking confirmation email.
 * This is a helper function and does not need to be part of the class.
 */
  function createBookingEmailContent({ bookingId, devoteeName, poojaType, temple, poojaDate, poojaTime, specialRequests }) {
    const templeNames = {
      'tirupati': 'Tirupati Balaji Temple, Andhra Pradesh',
      'varanasi': 'Kashi Vishwanath Temple, Varanasi',
      'jagannath': 'Jagannath Temple, Puri',
      'somnath': 'Somnath Temple, Gujarat',
      'golden-temple': 'Golden Temple, Amritsar',
      'meenakshi': 'Meenakshi Temple, Madurai',
      'rameshwaram': 'Ramanathaswamy Temple, Rameshwaram',
      'badrinath': 'Badrinath Temple, Uttarakhand',
      'kedarnath': 'Kedarnath Temple, Uttarakhand',
      'gangotri': 'Gangotri Temple, Uttarakhand',
      'yamunotri': 'Yamunotri Temple, Uttarakhand',
      'vaishno-devi': 'Vaishno Devi Temple, Jammu',
      'siddhivinayak': 'Siddhivinayak Temple, Mumbai',
      'shirdi': 'Shirdi Sai Baba Temple, Maharashtra',
      'sabarimala': 'Sabarimala Temple, Kerala',
      'bagalamukhi': 'Maa Bagalamukhi Temple, Haridwar',
      'kalighat': 'Kalighat Temple, Kolkata',
      'vindhyvasini': 'Maa Vindhyvasini',
      'loknath': 'Loknath Temple, Puri',
      'lingaraj': 'Lingaraj Temple, Bhubaneswar'
    };

    const templeName = templeNames[temple] || temple;
    const formattedDate = new Date(poojaDate).toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    const formattedTime = new Date(`2000-01-01T${poojaTime}`).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Pooja Booking Confirmation</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f8f9fa;
          }
          .container {
            background-color: #ffffff;
            border-radius: 10px;
            padding: 30px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          }
          .header {
            text-align: center;
            border-bottom: 3px solid #8B4513;
            padding-bottom: 20px;
            margin-bottom: 30px;
          }
          .header h1 {
            color: #8B4513;
            margin: 0;
            font-size: 28px;
          }
          .header p {
            color: #666;
            margin: 10px 0 0 0;
            font-size: 16px;
          }
          .booking-details {
            background-color: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
          }
          .booking-details h2 {
            color: #8B4513;
            margin-top: 0;
            font-size: 20px;
          }
          .detail-row {
            display: flex;
            justify-content: space-between;
            margin: 10px 0;
            padding: 8px 0;
            border-bottom: 1px solid #e9ecef;
          }
          .detail-row:last-child {
            border-bottom: none;
          }
          .detail-label {
            font-weight: bold;
            color: #495057;
          }
          .detail-value {
            color: #212529;
          }
          .booking-id {
            background-color: #e3f2fd;
            border: 1px solid #2196f3;
            border-radius: 5px;
            padding: 10px;
            text-align: center;
            margin: 20px 0;
          }
          .booking-id strong {
            color: #1976d2;
            font-size: 18px;
          }
          .next-steps {
            background-color: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
          }
          .next-steps h3 {
            color: #856404;
            margin-top: 0;
          }
          .next-steps ul {
            margin: 10px 0;
            padding-left: 20px;
          }
          .next-steps li {
            margin: 8px 0;
            color: #856404;
          }
          .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e9ecef;
            color: #6c757d;
            font-size: 14px;
          }
          .om-symbol {
            font-size: 24px;
            color: #8B4513;
            margin: 0 10px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🙏 Pooja Booking Confirmed</h1>
            <p>Your sacred ceremony has been successfully booked</p>
          </div>

          <div class="booking-id">
            <strong>Booking ID: ${bookingId}</strong>
          </div>

          <div class="booking-details">
            <h2>Booking Details</h2>
            <div class="detail-row">
              <span class="detail-label">Devotee Name:</span>
              <span class="detail-value">${devoteeName}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Pooja Type:</span>
              <span class="detail-value">${poojaType}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Temple:</span>
              <span class="detail-value">${templeName}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Date:</span>
              <span class="detail-value">${formattedDate}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Time:</span>
              <span class="detail-value">${formattedTime}</span>
            </div>
            ${specialRequests ? `
            <div class="detail-row">
              <span class="detail-label">Special Requests:</span>
              <span class="detail-value">${specialRequests}</span>
            </div>
            ` : ''}
          </div>

          <div class="next-steps">
            <h3>What's Next?</h3>
            <ul>
              <li>You will receive a live streaming link 30 minutes before your pooja time</li>
              <li>Please join the live stream 5 minutes before the scheduled time</li>
              <li>Ensure you have a stable internet connection for the best experience</li>
              <li>You can participate in the pooja from the comfort of your home</li>
            </ul>
          </div>

          <div class="footer">
            <p>
              <span class="om-symbol">ॐ</span>
              May the divine blessings be with you
              <span class="om-symbol">ॐ</span>
            </p>
            <p>Thank you for choosing Bhakti Bhoomi for your spiritual journey</p>
            <p>For any queries, please contact us at support@bhaktibhoomi.com</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
Pooja Booking Confirmation

Dear ${devoteeName},

Your pooja booking has been confirmed successfully!

Booking ID: ${bookingId}

Booking Details:
- Pooja Type: ${poojaType}
- Temple: ${templeName}
- Date: ${formattedDate}
- Time: ${formattedTime}
${specialRequests ? `- Special Requests: ${specialRequests}` : ''}

What's Next?
- You will receive a live streaming link 30 minutes before your pooja time
- Please join the live stream 5 minutes before the scheduled time
- Ensure you have a stable internet connection for the best experience
- You can participate in the pooja from the comfort of your home

May the divine blessings be with you!

Thank you for choosing Bhakti Bhoomi for your spiritual journey.
For any queries, please contact us at support@bhaktibhoomi.com
    `;

    return { html, text };
  }


class EmailService {
  async sendPoojaBookingConfirmation(bookingData) {
    try {
      // Generate the email content using the helper function from above
      const emailContent = createBookingEmailContent(bookingData);

      const msg = {
        to: bookingData.email,
        from: {
            name: 'Bhakti Bhoomi',
            email: process.env.SENDER_EMAIL
        },
        subject: `Pooja Booking Confirmed - ${bookingData.bookingId}`,
        html: emailContent.html,
        text: emailContent.text,
      };

      await sgMail.send(msg);
      console.log(`✅ Confirmation email sent successfully to ${bookingData.email}`);
      return { success: true };

    } catch (error) {
      console.error('SendGrid email sending failed:', error);
      // It's helpful to log the detailed error from SendGrid
      if (error.response) {
        console.error(error.response.body);
      }
      // Re-throw the error so the calling function knows something went wrong
      throw new Error('Failed to send confirmation email.');
    }
  }

  async sendAdminNotification(bookingData) {
    try {
      const { devoteeName, email, poojaType, temple, poojaDate, poojaTime } = bookingData;
      
      const msg = {
        to: process.env.ADMIN_EMAIL,
        from: {
            name: 'Bhakti Bhoomi Notifier',
            email: process.env.SENDER_EMAIL,
        },
        subject: `New Pooja Booking - ${devoteeName}`,
        html: `
          <h2>New Pooja Booking Received</h2>
          <p><strong>Devotee:</strong> ${devoteeName}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Pooja Type:</strong> ${poojaType}</p>
          <p><strong>Temple:</strong> ${temple}</p>
          <p><strong>Date & Time:</strong> ${new Date(poojaDate).toLocaleDateString()} at ${poojaTime}</p>
          <p>This booking has been successfully paid for.</p>
        `
      };

      await sgMail.send(msg);
      console.log(`✅ Admin notification sent successfully.`);
      return { success: true };

    } catch (error) {
      console.error('SendGrid admin notification failed:', error);
      if (error.response) {
        console.error(error.response.body);
      }
      return { success: false };
    }
  }
}

module.exports = new EmailService();