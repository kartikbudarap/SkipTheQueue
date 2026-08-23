const User = require('../models/User');
const {
  createResetToken,
  hashPassword,
  normalizeEmail,
  otpDeliveryFields,
  readResetToken
} = require('../services/auth.service');
const emailService = require('../services/email.service');

function unknownAccountResponse(res) {
  // Deliberately hide whether this email is registered.
  return res.json({
    message: 'If an account exists, an OTP has been sent',
    expiresIn: '10 minutes'
  });
}

async function sendPasswordResetOtp(email) {
  const otp = emailService.generateOTP();
  await emailService.storeOTP(email, otp, 'password_reset');
  const delivered = await emailService.sendOTP(email, otp, 'password_reset');

  return { otp, delivered };
}

async function forgotPassword(req, res) {
  try {
    const email = normalizeEmail(req.body.email);
    const user = await User.findOne({ email });

    if (!user) {
      return unknownAccountResponse(res);
    }

    const { otp, delivered } = await sendPasswordResetOtp(email);

    return res.json({
      message: delivered
        ? 'OTP sent to your email'
        : 'Email delivery is unavailable. Use the development OTP shown below.',
      expiresIn: '10 minutes',
      ...otpDeliveryFields(delivered, otp)
    });
  } catch {
    return res.status(500).json({ error: 'Failed to process forgot password request' });
  }
}

async function verifyOTP(req, res) {
  try {
    const { email, otp } = req.body;
    await emailService.verifyOTP(email, otp, 'password_reset');

    return res.json({
      message: 'OTP verified successfully',
      resetToken: createResetToken(normalizeEmail(email))
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
}

async function resetPassword(req, res) {
  try {
    const { email, otp, resetToken, newPassword } = req.body;

    if (
      typeof newPassword !== 'string'
      || newPassword.length < 6
      || newPassword.length > 128
    ) {
      return res.status(400).json({
        error: 'New password must contain between 6 and 128 characters'
      });
    }

    let resetClaims;
    try {
      resetClaims = readResetToken(resetToken);
    } catch {
      return res.status(400).json({
        error: 'Password reset session is invalid or expired'
      });
    }

    const normalizedEmail = normalizeEmail(email);
    const tokenBelongsToUser = resetClaims.purpose === 'password_reset'
      && resetClaims.email === normalizedEmail;

    if (!tokenBelongsToUser) {
      return res.status(400).json({
        error: 'Password reset session does not match this account'
      });
    }

    // Consume first so two simultaneous requests cannot reuse one OTP.
    await emailService.consumeOTP(email, otp, 'password_reset');

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.password = await hashPassword(newPassword);
    await user.save();

    return res.json({ message: 'Password reset successfully' });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
}

async function resendOTP(req, res) {
  try {
    const email = normalizeEmail(req.body.email);
    const user = await User.findOne({ email });

    if (!user) {
      return unknownAccountResponse(res);
    }

    const { otp, delivered } = await sendPasswordResetOtp(email);

    return res.json({
      message: delivered
        ? 'OTP resent to your email'
        : 'Email delivery is unavailable. Use the development OTP shown below.',
      expiresIn: '10 minutes',
      ...otpDeliveryFields(delivered, otp)
    });
  } catch {
    return res.status(500).json({ error: 'Failed to resend OTP' });
  }
}

module.exports = {
  forgotPassword,
  verifyOTP,
  resetPassword,
  resendOTP
};
