const User = require('../models/User');
const {
  createAuthToken,
  getValidationMessage,
  hashPassword,
  normalizeEmail,
  otpDeliveryFields,
  passwordMatches,
  userForResponse,
  validateRegistration
} = require('../services/auth.service');
const emailService = require('../services/email.service');

async function register(req, res) {
  try {
    const fullname = String(req.body.fullname || '').trim();
    const email = normalizeEmail(req.body.email);
    const { password, otp } = req.body;

    const validationError = validateRegistration(fullname, email, password);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists with this email' });
    }

    // Registration has two requests:
    // 1. No OTP: send a verification code.
    // 2. With OTP: verify the code and create the account.
    if (!otp) {
      const verificationCode = emailService.generateOTP();

      await emailService.storeOTP(
        email,
        verificationCode,
        'email_verification'
      );

      const delivered = await emailService.sendOTP(
        email,
        verificationCode,
        'email_verification'
      );

      return res.json({
        message: delivered
          ? 'OTP sent to your email. Please verify to complete registration.'
          : 'Email delivery is unavailable. Use the development OTP shown below.',
        requiresOtp: true,
        email,
        ...otpDeliveryFields(delivered, verificationCode)
      });
    }

    try {
      await emailService.consumeOTP(email, otp, 'email_verification');
    } catch (otpError) {
      return res.status(400).json({ error: otpError.message });
    }

    const user = new User({
      fullname,
      email,
      password: await hashPassword(password),
      role: 'user',
      emailVerified: true
    });

    await user.save();

    return res.status(201).json({
      message: 'User registered successfully',
      token: createAuthToken(user._id),
      user: userForResponse(user, true)
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: getValidationMessage(error) });
    }

    const message = error.message === 'Unable to send the verification email. Please try again.'
      ? error.message
      : 'Server error during registration';

    return res.status(500).json({ error: message });
  }
}

async function login(req, res) {
  try {
    const email = normalizeEmail(req.body.email);
    const { password, role } = req.body;

    if (typeof password !== 'string' || password.length > 128) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    if (!user.password) {
      return res.status(400).json({
        error: 'This account does not have a password. Use password reset to create one.'
      });
    }

    if (!user.emailVerified) {
      return res.status(403).json({
        error: 'Verify your email before signing in',
        requiresVerification: true,
        email: user.email
      });
    }

    if (role && user.role !== role) {
      return res.status(400).json({ error: 'Invalid credentials or workspace' });
    }

    if (!await passwordMatches(password, user.password)) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    return res.json({
      message: 'Login successful',
      token: createAuthToken(user._id),
      user: userForResponse(user)
    });
  } catch {
    return res.status(500).json({ error: 'Server error during login' });
  }
}

function getMe(req, res) {
  return res.json({
    message: 'User profile retrieved successfully',
    user: req.user
  });
}

module.exports = {
  register,
  login,
  getMe
};
