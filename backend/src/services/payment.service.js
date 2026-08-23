const crypto = require('crypto');
const Razorpay = require('razorpay');

const Order = require('../models/Order');
const PaymentSession = require('../models/PaymentSession');
const { emitOrderCreated } = require('../realtime/socket');

const DEMO_TOKEN_LIFETIME_IN_MS = 15 * 60 * 1000;
const CHECKOUT_LIFETIME_IN_MS = 24 * 60 * 60 * 1000;

function hasRazorpayKeys() {
  return Boolean(
    process.env.RAZORPAY_KEY_ID
    && process.env.RAZORPAY_KEY_SECRET
  );
}

function getRazorpayClient() {
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
  });
}

function createSignature(value, secret = process.env.RAZORPAY_KEY_SECRET) {
  return crypto
    .createHmac('sha256', secret)
    .update(value)
    .digest('hex');
}

function signaturesMatch(actual, expected) {
  const actualBuffer = Buffer.from(String(actual || ''), 'utf8');
  const expectedBuffer = Buffer.from(String(expected || ''), 'utf8');

  return actualBuffer.length === expectedBuffer.length
    && crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}

function createDemoToken({ paymentOrderId, userId, amount }) {
  const paymentDetails = {
    paymentOrderId,
    userId,
    amount,
    expiresAt: Date.now() + DEMO_TOKEN_LIFETIME_IN_MS
  };

  const payload = Buffer
    .from(JSON.stringify(paymentDetails))
    .toString('base64url');

  const signature = createSignature(payload, process.env.JWT_SECRET);
  return `${payload}.${signature}`;
}

function verifyDemoToken(token, userId) {
  const [payload, signature] = String(token || '').split('.');

  if (!payload || !signature) {
    throw new Error('Invalid demo payment token');
  }

  const expectedSignature = createSignature(payload, process.env.JWT_SECRET);
  if (!signaturesMatch(signature, expectedSignature)) {
    throw new Error('Invalid demo payment signature');
  }

  const paymentDetails = JSON.parse(
    Buffer.from(payload, 'base64url').toString('utf8')
  );

  const belongsToUser = paymentDetails.userId === String(userId);
  const isExpired = paymentDetails.expiresAt < Date.now();

  if (!belongsToUser || isExpired) {
    throw new Error('Demo payment token expired');
  }

  return paymentDetails;
}

function getCheckoutItems(pricedOrder) {
  return pricedOrder.items.map((item) => ({
    foodItem: item.foodItem,
    name: item.name,
    price: item.price,
    quantity: item.quantity
  }));
}

async function createCheckoutSession({
  user,
  orderData,
  pricedOrder,
  providerOrderId,
  demo
}) {
  return PaymentSession.create({
    user: user._id,
    providerOrderId,
    amountPaise: pricedOrder.totalPaise,
    items: getCheckoutItems(pricedOrder),
    customerName: String(orderData.customerName || user.fullname || '')
      .trim()
      .slice(0, 150),
    customerPhone: String(orderData.customerPhone || user.phone || '')
      .trim()
      .slice(0, 30),
    deliveryAddress: String(orderData.deliveryAddress || user.address || '')
      .trim()
      .slice(0, 500),
    specialInstructions: String(orderData.specialInstructions || '').slice(0, 500),
    demo,
    expiresAt: new Date(Date.now() + CHECKOUT_LIFETIME_IN_MS)
  });
}

async function findCompletedOrder(session) {
  if (session.status !== 'completed' || !session.order) {
    return null;
  }

  return Order.findById(session.order).populate('items.foodItem');
}

function getItemsStoredInSession(session) {
  return session.items.map((item) => ({
    foodItem: item.foodItem,
    name: item.name,
    price: item.price,
    quantity: item.quantity
  }));
}

function calculateTotalPaise(items) {
  return items.reduce(
    (total, item) => total + Math.round(item.price * 100) * item.quantity,
    0
  );
}

async function finalizePayment({ session, user, paymentId, method, demo }) {
  const previouslyCreatedOrder = await findCompletedOrder(session);
  if (previouslyCreatedOrder) {
    return { order: previouslyCreatedOrder, created: false };
  }

  // Claim the checkout before creating an order. This prevents the browser
  // callback and Razorpay webhook from creating the same order twice.
  const claimedSession = await PaymentSession.findOneAndUpdate(
    { _id: session._id, status: 'pending' },
    { $set: { status: 'processing' } },
    { new: true }
  );

  if (!claimedSession) {
    const latestSession = await PaymentSession.findById(session._id);
    const orderCreatedByAnotherRequest = latestSession
      ? await findCompletedOrder(latestSession)
      : null;

    if (orderCreatedByAnotherRequest) {
      return { order: orderCreatedByAnotherRequest, created: false };
    }

    throw new Error('Payment confirmation is already being processed');
  }

  try {
    const items = getItemsStoredInSession(session);
    const calculatedAmount = calculateTotalPaise(items);

    if (calculatedAmount !== session.amountPaise) {
      throw new Error('Stored checkout amount is inconsistent');
    }

    const duplicateOrder = await Order.findOne({
      'payment.razorpay_payment_id': paymentId
    }).populate('items.foodItem');

    if (duplicateOrder) {
      await PaymentSession.updateOne(
        { _id: session._id },
        { $set: { status: 'completed', order: duplicateOrder._id } }
      );

      return { order: duplicateOrder, created: false };
    }

    const order = new Order({
      user: user._id,
      items,
      total: session.amountPaise / 100,
      customerName: session.customerName || user.fullname,
      customerPhone: session.customerPhone || user.phone,
      deliveryAddress: session.deliveryAddress || user.address,
      specialInstructions: session.specialInstructions,
      payment: {
        razorpay_order_id: session.providerOrderId,
        razorpay_payment_id: paymentId,
        status: 'completed',
        amount: session.amountPaise / 100,
        payment_method: method,
        demo
      },
      status: 'pending'
    });

    await order.save();
    await order.populate('items.foodItem');

    await PaymentSession.updateOne(
      { _id: session._id },
      { $set: { status: 'completed', order: order._id } }
    );

    emitOrderCreated(order);
    return { order, created: true };
  } catch (error) {
    // Restore the checkout so a later callback can safely retry.
    await PaymentSession.updateOne(
      { _id: session._id, status: 'processing' },
      { $set: { status: 'pending' } }
    );

    throw error;
  }
}

module.exports = {
  createCheckoutSession,
  createDemoToken,
  createSignature,
  finalizePayment,
  getRazorpayClient,
  hasRazorpayKeys,
  signaturesMatch,
  verifyDemoToken
};
