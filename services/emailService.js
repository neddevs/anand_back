const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initializeTransporter();
  }

  initializeTransporter() {
    // Create transporter based on environment
    if (process.env.NODE_ENV === 'production') {
      // Production email configuration (Gmail, SendGrid, etc.)
      this.transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD
        }
      });
    } else {
      // Development configuration using Ethereal Email (fake SMTP)
      this.transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        auth: {
          user: process.env.ETHEREAL_USER || 'ethereal.user@ethereal.email',
          pass: process.env.ETHEREAL_PASS || 'ethereal.pass'
        }
      });
    }
  }

  async sendPoojaBookingConfirmation(bookingData) {
    try {
      const { devoteeName, email, poojaType, temple, poojaDate, poojaTime, specialRequests } = bookingData;
      
      // Generate booking ID
      const bookingId = `PB${Date.now()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
      
      // Create email content
      const emailContent = this.createBookingEmailContent({
        bookingId,
        devoteeName,
        poojaType,
        temple,
        poojaDate,
        poojaTime,
        specialRequests
      });

      const mailOptions = {
        from: process.env.EMAIL_FROM || 'noreply@bhaktibhoomi.com',
        to: email,
        subject: `Pooja Booking Confirmed - ${bookingId}`,
        html: emailContent.html,
        text: emailContent.text
      };

      const info = await this.transporter.sendMail(mailOptions);
      
      // In development, log the preview URL
      if (process.env.NODE_ENV !== 'production') {
        console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
      }

      return {
        success: true,
        messageId: info.messageId,
        bookingId,
        previewUrl: process.env.NODE_ENV !== 'production' ? nodemailer.getTestMessageUrl(info) : null
      };
    } catch (error) {
      console.error('Email sending failed:', error);
      throw new Error('Failed to send confirmation email');
    }
  }

  createBookingEmailContent({ bookingId, devoteeName, poojaType, temple, poojaDate, poojaTime, specialRequests }) {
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

  async sendAdminNotification(bookingData) {
    try {
      const { devoteeName, email, poojaType, temple, poojaDate, poojaTime } = bookingData;
      
      const mailOptions = {
        from: process.env.EMAIL_FROM || 'noreply@bhaktibhoomi.com',
        to: process.env.ADMIN_EMAIL || 'admin@bhaktibhoomi.com',
        subject: `New Pooja Booking - ${devoteeName}`,
        html: `
          <h2>New Pooja Booking Received</h2>
          <p><strong>Devotee:</strong> ${devoteeName}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Pooja Type:</strong> ${poojaType}</p>
          <p><strong>Temple:</strong> ${temple}</p>
          <p><strong>Date:</strong> ${poojaDate}</p>
          <p><strong>Time:</strong> ${poojaTime}</p>
          <p><strong>Booking Time:</strong> ${new Date().toLocaleString()}</p>
        `
      };

      await this.transporter.sendMail(mailOptions);
      return { success: true };
    } catch (error) {
      console.error('Admin notification failed:', error);
      // Don't throw error for admin notification failure
      return { success: false, error: error.message };
    }
  }
}

module.exports = new EmailService();
