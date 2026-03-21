const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();

// ── CORS ──────────────────────────────────────────────────────────────────────
app.use(cors());

// ── Body Parser ───────────────────────────────────────────────────────────────
app.use(express.json());

// ── Jobs Data File (persists on disk) ─────────────────────────────────────────
const JOBS_FILE = path.join(__dirname, 'jobs.json');

function readJobs() {
  try {
    if (!fs.existsSync(JOBS_FILE)) return [];
    const raw = fs.readFileSync(JOBS_FILE, 'utf8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeJobs(jobs) {
  fs.writeFileSync(JOBS_FILE, JSON.stringify(jobs, null, 2), 'utf8');
}

// ── Health Check ──────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.status(200).json({ status: 'ApplyEase Backend is running ✅' });
});

// ── JOBS API ──────────────────────────────────────────────────────────────────

// GET all jobs (public — used by CurrentOpenings page)
app.get('/api/jobs', (req, res) => {
  const jobs = readJobs();
  res.status(200).json(jobs);
});

// POST create a new job (admin only — protected by secret key)
app.post('/api/jobs', (req, res) => {
  const adminKey = req.headers['x-admin-key'];
  if (adminKey !== process.env.ADMIN_KEY) {
    return res.status(401).json({ success: false, message: 'Unauthorized.' });
  }
  const jobs = readJobs();
  const newJob = { ...req.body, id: Date.now() };
  jobs.unshift(newJob); // newest first
  writeJobs(jobs);
  res.status(201).json({ success: true, job: newJob });
});

// PUT update an existing job (admin only)
app.put('/api/jobs/:id', (req, res) => {
  const adminKey = req.headers['x-admin-key'];
  if (adminKey !== process.env.ADMIN_KEY) {
    return res.status(401).json({ success: false, message: 'Unauthorized.' });
  }
  const jobs = readJobs();
  const id = Number(req.params.id);
  const index = jobs.findIndex(j => j.id === id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Job not found.' });
  }
  jobs[index] = { ...req.body, id };
  writeJobs(jobs);
  res.status(200).json({ success: true, job: jobs[index] });
});

// DELETE a job (admin only)
app.delete('/api/jobs/:id', (req, res) => {
  const adminKey = req.headers['x-admin-key'];
  if (adminKey !== process.env.ADMIN_KEY) {
    return res.status(401).json({ success: false, message: 'Unauthorized.' });
  }
  const jobs = readJobs();
  const id = Number(req.params.id);
  const updated = jobs.filter(j => j.id !== id);
  if (updated.length === jobs.length) {
    return res.status(404).json({ success: false, message: 'Job not found.' });
  }
  writeJobs(updated);
  res.status(200).json({ success: true });
});

// ── CONTACT / BOOKING ENDPOINT ────────────────────────────────────────────────
app.post('/api/contact', async (req, res) => {
  const { fullName, email, phone, service, message, preferredDate } = req.body;

  if (!fullName || !email || !service) {
    return res.status(400).json({ success: false, message: 'Missing required fields.' });
  }

  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.error('❌ EMAIL_USER or EMAIL_PASS is not set!');
    return res.status(500).json({ success: false, message: 'Server email configuration error.' });
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const mailOptions = {
    from: `"ApplyEase Bot" <${process.env.EMAIL_USER}>`,
    to: process.env.EMAIL_USER,
    replyTo: email,
    subject: `New ApplyEase Booking: ${service} — ${fullName}`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #1e293b; color: #ffffff; padding: 30px 20px; text-align: center;">
          <h1 style="margin: 0; font-size: 24px; font-weight: 600;">New Booking Request</h1>
          <p style="margin: 8px 0 0 0; color: #94a3b8; font-size: 14px;">ApplyEase Online Services</p>
        </div>
        <div style="padding: 30px;">
          <p style="font-size: 16px; color: #334155; margin-bottom: 25px;">
            New service request from <strong>${fullName}</strong>.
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
                <td style="padding: 12px 0; border-bottom: 1px solid #f1f5f9; color: #0f172a; font-weight: 500; font-size: 15px;">
                  <a href="mailto:${email}" style="color: #2563eb; text-decoration: none;">${email}</a>
                </td>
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
          <p style="margin: 0; font-size: 12px; color: #64748b;">Generated by ApplyEase Backend Server.</p>
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✅ Email sent: ${service} by ${fullName}`);
    res.status(200).json({ success: true, message: 'Email sent successfully!' });
  } catch (error) {
    console.error('❌ Email error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to send email. Please try again.' });
  }
});

// ── Start Server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ ApplyEase Backend running on port ${PORT}`);
  console.log(`   EMAIL_USER configured: ${!!process.env.EMAIL_USER}`);
  console.log(`   EMAIL_PASS configured: ${!!process.env.EMAIL_PASS}`);
  console.log(`   ADMIN_KEY  configured: ${!!process.env.ADMIN_KEY}`);
});