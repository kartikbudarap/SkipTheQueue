const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const AUTH_TOKEN_LIFETIME = '24h';
const RESET_TOKEN_LIFETIME = '10m';
const PASSWORD_HASH_ROUNDS = 12;

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function createAuthToken(userId) {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: AUTH_TOKEN_LIFETIME }
  );
}

function createResetToken(email) {
  return jwt.sign(
    { email, purpose: 'password_reset' },
    process.env.JWT_SECRET,
    { expiresIn: RESET_TOKEN_LIFETIME }
  );
}

function readResetToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

async function hashPassword(password) {
  return bcrypt.hash(password, PASSWORD_HASH_ROUNDS);
}

async function passwordMatches(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}

function userForResponse(user, includeVerificationStatus = false) {
  const publicUser = {
    id: user._id,
    fullname: user.fullname,
    email: user.email,
    role: user.role,
    phone: user.phone,
    address: user.address,
    avatar: user.avatar
  };

  if (includeVerificationStatus) {
    publicUser.emailVerified = true;
  }

  return publicUser;
}

function getValidationMessage(error) {
  return Object.values(error.errors)
    .map((validationError) => validationError.message)
    .join(', ');
}

function validateRegistration(fullname, email, password) {
  if (!fullname || !email || !password) {
    return 'Full name, email, and password are required';
  }

  if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
    return 'Password must contain between 6 and 128 characters';
  }

  if (fullname.length < 2 || fullname.length > 150) {
    return 'Full name must contain between 2 and 150 characters';
  }

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return 'Enter a valid email address';
  }

  return null;
}

function otpDeliveryFields(delivered, otp) {
  const canShowDevelopmentOtp = process.env.NODE_ENV !== 'production'
    && !delivered;

  return {
    delivery: delivered ? 'email' : 'development',
    ...(canShowDevelopmentOtp ? { devOtp: otp } : {})
  };
}

module.exports = {
  createAuthToken,
  createResetToken,
  getValidationMessage,
  hashPassword,
  normalizeEmail,
  otpDeliveryFields,
  passwordMatches,
  readResetToken,
  userForResponse,
  validateRegistration
};
