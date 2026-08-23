const crypto = require('crypto');
const nodemailer = require('nodemailer');

const OTP = require('../models/OTP');

const OTP_LIFETIME_IN_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const emailTransporter = nodemailer.createTransport({
  service: 'gmail',
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  socketTimeout: 15_000,
  auth: {
    user: process.env.EMAIL_USER,
    // Gmail app passwords may be copied with spaces, but SMTP needs them removed.
    pass: (process.env.EMAIL_PASS || '').replace(/\s/g, '')
  }
});

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function getOtpSecret() {
  const secret = process.env.OTP_SECRET || process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('OTP_SECRET or JWT_SECRET must be configured');
  }

  return secret;
}

function hashOTP(otp) {
  return crypto
    .createHmac('sha256', getOtpSecret())
    .update(String(otp))
    .digest('hex');
}

function matchesOTP(candidate, expectedHash) {
  const candidateHash = Buffer.from(hashOTP(candidate), 'hex');
  const storedHash = Buffer.from(expectedHash || '', 'hex');

  return candidateHash.length === storedHash.length
    && crypto.timingSafeEqual(candidateHash, storedHash);
}

function getEmailContent(type, otp) {
  const isPasswordReset = type === 'password_reset';

  return {
    subject: isPasswordReset
      ? 'Password Reset OTP - Food Ordering System'
      : 'Email Verification - Food Ordering System',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #ef4444;">Food Ordering System</h2>
        <div style="background: #f8fafc; padding: 20px; border-radius: 10px;">
          <h3>${isPasswordReset ? 'Password Reset' : 'Email Verification'}</h3>
          <p>Your verification code is:</p>
          <div style="font-size: 32px; font-weight: bold; color: #ef4444; letter-spacing: 8px; text-align: center; margin: 20px 0;">
            ${otp}
          </div>
          <p>This code will expire in 10 minutes.</p>
          <p style="color: #6b7280; font-size: 12px;">
            If you didn't request this, please ignore this email.
          </p>
        </div>
      </div>
    `
  };
}

function generateOTP() {
  return crypto.randomInt(100_000, 1_000_000).toString();
}

async function sendOTP(email, otp, type = 'password_reset') {
  try {
    const { subject, html } = getEmailContent(type, otp);

    await emailTransporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject,
      html
    });

    return true;
  } catch (error) {
    console.error('OTP email delivery failed:', error.message);

    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[DEV OTP] ${email}: ${otp}`);
      return false;
    }

    throw new Error('Unable to send the verification email. Please try again.');
  }
}

async function storeOTP(email, otp, type) {
  try {
    const normalizedEmail = normalizeEmail(email);

    // Only the newest code should work, so invalidate every older unused code.
    await OTP.updateMany(
      { email: normalizedEmail, type, used: false },
      { used: true }
    );

    return await OTP.create({
      email: normalizedEmail,
      otpHash: hashOTP(otp),
      type,
      expiresAt: new Date(Date.now() + OTP_LIFETIME_IN_MS)
    });
  } catch {
    throw new Error('Failed to store OTP');
  }
}

async function verifyOTP(email, otp, type) {
  try {
    const otpDocument = await OTP.findOne({
      email: normalizeEmail(email),
      type,
      used: false,
      expiresAt: { $gt: new Date() }
    })
      .sort({ createdAt: -1 })
      .select('+otpHash');

    if (!otpDocument || otpDocument.attempts >= MAX_OTP_ATTEMPTS) {
      throw new Error('Invalid or expired OTP');
    }

    if (!matchesOTP(otp, otpDocument.otpHash)) {
      otpDocument.attempts += 1;

      if (otpDocument.attempts >= MAX_OTP_ATTEMPTS) {
        otpDocument.used = true;
      }

      await otpDocument.save();
      throw new Error('Invalid or expired OTP');
    }

    return otpDocument;
  } catch (error) {
    if (error.message === 'Invalid or expired OTP') {
      throw error;
    }

    throw new Error('OTP verification failed');
  }
}

async function consumeOTP(email, otp, type) {
  const otpDocument = await emailService.verifyOTP(email, otp, type);

  // The conditional update prevents two requests from consuming one OTP.
  const consumedOTP = await OTP.findOneAndUpdate(
    { _id: otpDocument._id, used: false },
    { $set: { used: true } },
    { new: true }
  );

  if (!consumedOTP) {
    throw new Error('OTP has already been used');
  }

  return true;
}

async function cleanupExpiredOTPs() {
  try {
    return await OTP.deleteMany({ expiresAt: { $lt: new Date() } });
  } catch {
    return undefined;
  }
}

const emailService = {
  generateOTP,
  sendOTP,
  storeOTP,
  verifyOTP,
  consumeOTP,
  cleanupExpiredOTPs
};

module.exports = emailService;
