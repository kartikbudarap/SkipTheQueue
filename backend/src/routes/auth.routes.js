const express = require('express');
const authController = require('../controllers/auth.controller');
const emailVerificationController = require('../controllers/email-verification.controller');
const passwordController = require('../controllers/password.controller');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Registration, login, and current session
router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/me', auth, authController.getMe);

// Password reset and email verification
router.post('/forgot-password', passwordController.forgotPassword);
router.post('/verify-otp', passwordController.verifyOTP);
router.post('/reset-password', passwordController.resetPassword);
router.post('/resend-otp', passwordController.resendOTP);
router.post('/verify-email', emailVerificationController.verifyEmail);
router.post(
  '/resend-verification',
  emailVerificationController.resendVerification
);

module.exports = router;
