const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Allow your React app to talk to this server
app.use(cors());
// Allow the server to read JSON data from the form
app.use(express.json());

// The API endpoint your React app will call
app.post('/api/contact', async (req, res) => {
  const { fullName, email, phone, service, message, preferredDate } = req.body;

  // 1. Configure Nodemailer to use your Gmail
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });

  // 2. Format the email you will receive (Premium HTML Template)
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: process.env.EMAIL_USER, // Sends the email to yourself
    replyTo: email, // If you hit 'reply' in Gmail, it goes to the customer
    subject: `New ApplyEase Booking: ${service} - ${fullName}`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
        
        <div style="background-color: #1e293b; color: #ffffff; padding: 30px 20px; text-align: center;">
          <h1 style="margin: 0; font-size: 24px; font-weight: 600; letter-spacing: 0.5px;">New Booking Request</h1>
          <p style="margin: 8px 0 0 0; color: #94a3b8; font-size: 14px;">ApplyEase Online Services</p>
        </div>

        <div style="padding: 30px;">
          <p style="font-size: 16px; color: #334155; margin-bottom: 25px;">
            You have received a new service request from <strong>${fullName}</strong>.
          </p>

          <table style="width: 100%; border-collapse: collapse; margin-bottom: 25px;">
            <tbody>
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #f1f5f9; color: #64748b; font-size: 14px; width: 35%;">Service Required</td>
                <td style="padding: 12px 0; border-bottom: 1px solid #f1f5f9; color: #0f172a; font-weight: 600; font-size: 15px;">${service}</td>
              </tr>
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #f1f5f9; color: #64748b; font-size: 14px;">Full Name</td>
                <td style="padding: 12px 0; border-bottom: 1px solid #f1f5f9; color: #0f172a; font-weight: 500; font-size: 15px;">${fullName}</td>
              </tr>
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #f1f5f9; color: #64748b; font-size: 14px;">Email Address</td>
                <td style="padding: 12px 0; border-bottom: 1px solid #f1f5f9; color: #2563eb; font-weight: 500; font-size: 15px;"><a href="mailto:${email}" style="color: #2563eb; text-decoration: none;">${email}</a></td>
              </tr>
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #f1f5f9; color: #64748b; font-size: 14px;">Phone Number</td>
                <td style="padding: 12px 0; border-bottom: 1px solid #f1f5f9; color: #0f172a; font-weight: 500; font-size: 15px;">${phone || '<i>Not provided</i>'}</td>
              </tr>
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #f1f5f9; color: #64748b; font-size: 14px;">Preferred Date</td>
                <td style="padding: 12px 0; border-bottom: 1px solid #f1f5f9; color: #0f172a; font-weight: 500; font-size: 15px;">${preferredDate || '<i>Not specified</i>'}</td>
              </tr>
            </tbody>
          </table>

          <div style="background-color: #f8fafc; border-left: 4px solid #3b82f6; padding: 15px 20px; border-radius: 4px;">
            <p style="margin: 0 0 8px 0; color: #64748b; font-size: 13px; font-weight: 600; text-transform: uppercase;">Additional Message</p>
            <p style="margin: 0; color: #334155; font-size: 15px; line-height: 1.5; white-space: pre-wrap;">${message || '<i>No additional details provided.</i>'}</p>
          </div>
        </div>

        <div style="background-color: #f1f5f9; padding: 15px; text-align: center; border-top: 1px solid #e2e8f0;">
          <p style="margin: 0; font-size: 12px; color: #64748b;">This email was generated securely by the ApplyEase Backend Server.</p>
        </div>
      </div>
    `
  };

  // 3. Send the email
  try {
    await transporter.sendMail(mailOptions);
    res.status(200).json({ success: true, message: 'Email sent successfully!' });
  } catch (error) {
    console.error('Error sending email:', error);
    res.status(500).json({ success: false, message: 'Failed to send email.' });
  }
});

// Start the server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`ApplyEase Backend running on port ${PORT}`);
});