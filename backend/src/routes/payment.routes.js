const express = require('express');
const paymentController = require('../controllers/payment.controller');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Checkout and payment confirmation require a signed-in customer.
router.post('/razorpay/order', auth, paymentController.createRazorpayOrder);
router.post('/razorpay/verify', auth, paymentController.verifyRazorpayPayment);

// Public diagnostic endpoint used by the checkout UI.
router.get('/status', paymentController.getPaymentStatus);

module.exports = router;
