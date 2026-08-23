const crypto = require('crypto');

const PaymentSession = require('../models/PaymentSession');
const User = require('../models/User');
const {
  createCheckoutSession,
  createDemoToken,
  createSignature,
  finalizePayment,
  getRazorpayClient,
  hasRazorpayKeys,
  signaturesMatch,
  verifyDemoToken
} = require('../services/payment.service');
const { priceOrderItems } = require('../utils/orderPricing');

async function createLocalDemoOrder(req, res, orderData, pricedOrder) {
  const paymentOrderId = `order_demo_${crypto.randomBytes(8).toString('hex')}`;

  await createCheckoutSession({
    user: req.user,
    orderData,
    pricedOrder,
    providerOrderId: paymentOrderId,
    demo: true
  });

  return res.json({
    success: true,
    demo: true,
    paymentOrderId,
    amount: pricedOrder.total,
    amountPaise: pricedOrder.totalPaise,
    currency: 'INR',
    demoToken: createDemoToken({
      paymentOrderId,
      userId: String(req.user._id),
      amount: pricedOrder.totalPaise
    })
  });
}

async function createRazorpayOrder(req, res) {
  try {
    const orderData = req.body.orderData || {};

    // Never trust prices sent by the browser. Read current prices from MongoDB.
    const pricedOrder = await priceOrderItems(orderData.items);

    if (!hasRazorpayKeys()) {
      if (process.env.NODE_ENV === 'production') {
        return res.status(503).json({
          success: false,
          error: 'Payment gateway is not configured'
        });
      }

      return createLocalDemoOrder(req, res, orderData, pricedOrder);
    }

    const providerOrder = await getRazorpayClient().orders.create({
      amount: pricedOrder.totalPaise,
      currency: 'INR',
      receipt: `canteen_${Date.now()}`,
      notes: {
        userId: String(req.user._id),
        environment: process.env.NODE_ENV || 'development'
      }
    });

    await createCheckoutSession({
      user: req.user,
      orderData,
      pricedOrder,
      providerOrderId: providerOrder.id,
      demo: false
    });

    return res.json({
      success: true,
      demo: false,
      keyId: process.env.RAZORPAY_KEY_ID,
      paymentOrderId: providerOrder.id,
      amount: pricedOrder.total,
      amountPaise: providerOrder.amount,
      currency: providerOrder.currency
    });
  } catch (error) {
    const isCustomerInputError = /item|order amount|quantity|available/i.test(error.message);
    const status = isCustomerInputError ? 400 : 502;

    return res.status(status).json({
      success: false,
      error: error.message || 'Unable to start payment'
    });
  }
}

async function verifyRazorpayPayment(req, res) {
  try {
    const {
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      demoToken
    } = req.body;

    if (!razorpayOrderId) {
      return res.status(400).json({
        success: false,
        error: 'Payment order ID is required'
      });
    }

    const session = await PaymentSession.findOne({
      providerOrderId: razorpayOrderId,
      user: req.user._id
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Checkout session not found or expired'
      });
    }

    let paymentId = razorpayPaymentId;
    let paymentMethod = 'upi';
    let isDemoPayment = false;

    if (demoToken) {
      if (process.env.NODE_ENV === 'production' || !session.demo) {
        return res.status(403).json({
          success: false,
          error: 'Demo payments are disabled'
        });
      }

      const demoDetails = verifyDemoToken(demoToken, req.user._id);
      const demoDetailsMatch = demoDetails.paymentOrderId === session.providerOrderId
        && demoDetails.amount === session.amountPaise;

      if (!demoDetailsMatch) {
        return res.status(409).json({
          success: false,
          error: 'Demo payment amount mismatch'
        });
      }

      paymentId = `pay_demo_${crypto.randomBytes(8).toString('hex')}`;
      paymentMethod = 'upi_demo';
      isDemoPayment = true;
    } else {
      if (!hasRazorpayKeys()) {
        return res.status(503).json({
          success: false,
          error: 'Razorpay Test Mode is not configured'
        });
      }

      if (!razorpayPaymentId || !razorpaySignature) {
        return res.status(400).json({
          success: false,
          error: 'Razorpay verification details are required'
        });
      }

      const expectedSignature = createSignature(
        `${razorpayOrderId}|${razorpayPaymentId}`
      );

      if (!signaturesMatch(razorpaySignature, expectedSignature)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid Razorpay payment signature'
        });
      }

      const providerOrder = await getRazorpayClient().orders.fetch(razorpayOrderId);
      const providerOrderIsValid = providerOrder.amount === session.amountPaise
        && providerOrder.notes?.userId === String(req.user._id)
        && providerOrder.status === 'paid';

      if (!providerOrderIsValid) {
        return res.status(409).json({
          success: false,
          error: 'Razorpay order verification failed'
        });
      }
    }

    const result = await finalizePayment({
      session,
      user: req.user,
      paymentId,
      method: paymentMethod,
      demo: isDemoPayment
    });

    return res.status(result.created ? 201 : 200).json({
      success: true,
      demo: isDemoPayment,
      message: result.created
        ? 'Payment verified and order placed'
        : 'Order already confirmed',
      data: result.order
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        error: 'Payment was already used for an order'
      });
    }

    return res.status(500).json({
      success: false,
      error: error.message || 'Payment verification failed'
    });
  }
}

async function handleRazorpayWebhook(req, res) {
  try {
    if (!process.env.RAZORPAY_WEBHOOK_SECRET) {
      return res.status(503).json({ error: 'Webhook is not configured' });
    }

    const receivedSignature = req.header('x-razorpay-signature');
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
    const expectedSignature = createSignature(
      rawBody,
      process.env.RAZORPAY_WEBHOOK_SECRET
    );

    if (!signaturesMatch(receivedSignature, expectedSignature)) {
      return res.status(401).json({ error: 'Invalid webhook signature' });
    }

    const event = JSON.parse(rawBody.toString('utf8'));
    if (event.event !== 'payment.captured') {
      return res.json({ received: true, ignored: true });
    }

    const payment = event.payload?.payment?.entity;
    const session = await PaymentSession.findOne({
      providerOrderId: payment?.order_id
    });

    if (!session) {
      return res.json({ received: true, ignored: true });
    }

    const user = await User.findById(session.user);
    if (!user) {
      return res.status(409).json({
        error: 'Checkout user no longer exists'
      });
    }

    await finalizePayment({
      session,
      user,
      paymentId: payment.id,
      method: payment.method || 'razorpay',
      demo: false
    });

    return res.json({ received: true });
  } catch (error) {
    return res.status(500).json({
      error: error.message || 'Webhook processing failed'
    });
  }
}

function getPaymentStatus(req, res) {
  const configured = hasRazorpayKeys();

  return res.json({
    success: true,
    data: {
      service: 'Razorpay',
      configured,
      webhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
      mode: configured ? 'test' : 'local-demo',
      realMoney: false
    }
  });
}

module.exports = {
  createRazorpayOrder,
  verifyRazorpayPayment,
  handleRazorpayWebhook,
  getPaymentStatus
};
