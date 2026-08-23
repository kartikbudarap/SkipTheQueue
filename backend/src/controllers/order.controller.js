const Order = require('../models/Order');
const { emitOrderUpdated } = require('../realtime/socket');
const { issuePickupCredentials } = require('../services/pickup.service');
const { ORDER_STATUSES, canTransition } = require('../utils/orderWorkflow');

function buildOrderFilter(req) {
  const filter = {};

  // Customers can retrieve only their own orders. Staff can retrieve all orders.
  if (req.user.role === 'user') {
    filter.user = req.user._id;
  }

  if (req.query.status && req.query.status !== 'all') {
    filter.status = req.query.status;
  }

  return filter;
}

async function getOrders(req, res) {
  try {
    const filter = buildOrderFilter(req);
    const orders = await Order.find(filter)
      .populate('items.foodItem')
      .populate('user', 'fullname email phone')
      .sort({ createdAt: -1 });

    return res.json({
      message: 'Orders retrieved successfully',
      data: orders
    });
  } catch {
    return res.status(500).json({ error: 'Failed to retrieve orders' });
  }
}

async function getOrderById(req, res) {
  try {
    let order;

    if (req.user.role === 'user') {
      // Adding the user ID prevents customers from accessing another order.
      order = await Order.findOne({
        _id: req.params.id,
        user: req.user._id
      }).populate('items.foodItem');
    } else {
      order = await Order.findById(req.params.id)
        .populate('items.foodItem')
        .populate('user', 'fullname email phone');
    }

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    return res.json({
      message: 'Order retrieved successfully',
      data: order
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid order ID' });
    }

    return res.status(500).json({ error: 'Failed to retrieve order' });
  }
}

async function createOrder(req, res) {
  return res.status(403).json({
    error: 'Direct order creation is disabled. Complete the verified payment flow.'
  });
}

async function updateOrderStatus(req, res) {
  try {
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    if (status === 'completed') {
      return res.status(409).json({
        error: 'Use pickup verification to complete a ready order'
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const paymentIsComplete = order.payment?.status === 'completed';
    if (status !== 'cancelled' && !paymentIsComplete) {
      return res.status(409).json({
        error: 'Payment must be completed before this order can be processed'
      });
    }

    if (!canTransition(order.status, status)) {
      return res.status(409).json({
        error: `Order cannot move from ${order.status} to ${status}`
      });
    }

    order.status = status;
    order.statusHistory.push({
      status,
      changedBy: req.user._id
    });

    if (status === 'ready') {
      issuePickupCredentials(order);
    }

    await order.save();

    const populatedOrder = await Order.findById(order._id)
      .populate('items.foodItem')
      .populate('user', 'fullname email phone');

    if (!populatedOrder) {
      return res.status(404).json({ error: 'Order not found' });
    }

    emitOrderUpdated(populatedOrder);

    return res.json({
      message: `Order status updated to ${status}`,
      data: populatedOrder
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid order ID' });
    }

    return res.status(500).json({
      error: 'Failed to update order status'
    });
  }
}

module.exports = {
  getOrders,
  getOrderById,
  createOrder,
  updateOrderStatus
};
