const User = require('../models/User');
const {
  createAuthToken,
  normalizeEmail,
  otpDeliveryFields,
  userForResponse
} = require('../services/auth.service');
const emailService = require('../services/email.service');

async function verifyEmail(req, res) {
  try {
    const email = normalizeEmail(req.body.email);
    const { otp } = req.body;

    await emailService.consumeOTP(email, otp, 'email_verification');

    const user = await User.findOneAndUpdate(
      { email },
      { emailVerified: true },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json({
      message: 'Email verified successfully',
      token: createAuthToken(user._id),
      user: userForResponse(user, true)
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
}

async function resendVerification(req, res) {
  try {
    const email = normalizeEmail(req.body.email);
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.emailVerified) {
      return res.status(400).json({ error: 'Email is already verified' });
    }

    const otp = emailService.generateOTP();
    await emailService.storeOTP(email, otp, 'email_verification');
    const delivered = await emailService.sendOTP(
      email,
      otp,
      'email_verification'
    );

    return res.json({
      message: delivered
        ? 'Verification OTP resent to your email'
        : 'Email delivery is unavailable. Use the development OTP shown below.',
      expiresIn: '10 minutes',
      ...otpDeliveryFields(delivered, otp)
    });
  } catch {
    return res.status(500).json({ error: 'Failed to resend verification email' });
  }
}

module.exports = {
  verifyEmail,
  resendVerification
};
