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

  // 2. Format the email you will receive
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: process.env.EMAIL_USER, // Sends the email to yourself
    replyTo: email, // If you hit 'reply' in Gmail, it goes to the customer
    subject: `New ApplyEase Booking: ${service} - ${fullName}`,
    text: `
      You have a new service request!
      
      Name: ${fullName}
      Email: ${email}
      Phone: ${phone || 'Not provided'}
      Service: ${service}
      Preferred Date: ${preferredDate || 'Not specified'}
      
      Message:
      ${message || 'No additional message'}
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
  console.log(`ApplyEase Backend running on http://localhost:${PORT}`);
});