const Order = require('../models/Order');
const { emitOrderUpdated } = require('../realtime/socket');
const {
  issuePickupCredentials,
  pickupCredentialIsValid
} = require('../services/pickup.service');
const { decryptCredential } = require('../utils/pickupSecurity');

async function getPickupPass(req, res) {
  try {
    // Including the user ID in the query is the ownership check.
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id
    }).select('+pickup.credentialCiphertext');

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status !== 'ready') {
      return res.status(409).json({
        error: 'Pickup pass is available only when the order is ready'
      });
    }

    const passIsMissing = !order.pickup?.credentialCiphertext;
    const passHasExpired = order.pickup?.expiresAt <= new Date();

    if (passIsMissing || passHasExpired) {
      return res.status(410).json({
        error: 'Pickup pass has expired. Ask the counter to issue a new pass.'
      });
    }

    if (order.pickup.verifiedAt) {
      return res.status(409).json({ error: 'Order has already been collected' });
    }

    const decrypted = decryptCredential(order.pickup.credentialCiphertext);
    const credentials = JSON.parse(decrypted);

    return res.json({
      message: 'Pickup pass retrieved',
      data: {
        pin: credentials.pin,
        token: credentials.token,
        expiresAt: order.pickup.expiresAt
      }
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid order ID' });
    }

    return res.status(500).json({ error: 'Failed to retrieve pickup pass' });
  }
}

async function reissuePickupPass(req, res) {
  try {
    const order = await Order.findById(req.params.id)
      .select('+pickup.codeHash +pickup.tokenHash +pickup.credentialCiphertext');

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status !== 'ready') {
      return res.status(409).json({
        error: 'Only ready orders can receive a new pickup pass'
      });
    }

    if (order.pickup?.verifiedAt) {
      return res.status(409).json({ error: 'Order has already been collected' });
    }

    issuePickupCredentials(order);
    await order.save();

    return res.json({
      message: 'Pickup pass reissued',
      data: {
        orderId: order._id,
        expiresAt: order.pickup.expiresAt
      }
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid order ID' });
    }

    return res.status(500).json({ error: 'Failed to reissue pickup pass' });
  }
}

async function verifyPickup(req, res) {
  try {
    const pin = String(req.body.pin || '').trim();
    const token = String(req.body.token || '').trim();

    if (!pin && !token) {
      return res.status(400).json({
        error: 'Pickup PIN or QR token is required'
      });
    }

    const order = await Order.findById(req.params.id)
      .select('+pickup.codeHash +pickup.tokenHash');

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status !== 'ready') {
      return res.status(409).json({ error: 'Only ready orders can be collected' });
    }

    const paymentStillPending = order.payment?.payment_method
      && order.payment.status !== 'completed';

    if (paymentStillPending) {
      return res.status(409).json({
        error: 'Payment must be completed before pickup'
      });
    }

    if (order.pickup?.verifiedAt) {
      return res.status(409).json({ error: 'Order has already been collected' });
    }

    if (!order.pickup?.expiresAt || order.pickup.expiresAt <= new Date()) {
      return res.status(410).json({ error: 'Pickup pass has expired' });
    }

    const credentialIsValid = pickupCredentialIsValid(pin, token, order.pickup);

    if (!credentialIsValid) {
      return res.status(422).json({
        error: 'Incorrect pickup PIN or QR code'
      });
    }

    // Only one concurrent request can change a ready, uncollected order.
    const completedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        status: 'ready',
        'pickup.verifiedAt': { $exists: false }
      },
      {
        $set: {
          status: 'completed',
          'pickup.verifiedAt': new Date(),
          'pickup.verifiedBy': req.user._id
        },
        $push: {
          statusHistory: {
            status: 'completed',
            changedBy: req.user._id,
            changedAt: new Date()
          }
        }
      },
      { new: true }
    )
      .populate('items.foodItem')
      .populate('user', 'fullname email phone');

    if (!completedOrder) {
      return res.status(409).json({ error: 'Order was already collected' });
    }

    emitOrderUpdated(completedOrder);

    return res.json({
      message: 'Pickup verified and order completed',
      data: completedOrder
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid order ID' });
    }

    return res.status(500).json({ error: 'Failed to verify pickup' });
  }
}

module.exports = {
  getPickupPass,
  reissuePickupPass,
  verifyPickup
};
