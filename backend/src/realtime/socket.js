const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

const Order = require('../models/Order');
const User = require('../models/User');

let socketServer;

async function authenticateConnection(socket, next) {
  const token = socket.handshake.auth?.token;

  if (!token) {
    return next(new Error('Authentication required'));
  }

  try {
    const tokenData = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(tokenData.userId).select('_id role');

    if (!user) {
      return next(new Error('User not found'));
    }

    // Store only the information needed by later socket handlers.
    socket.user = {
      id: String(user._id),
      role: user.role
    };

    return next();
  } catch (error) {
    const message = error.name === 'TokenExpiredError'
      ? 'Token expired'
      : 'Invalid authentication';

    return next(new Error(message));
  }
}

async function getOrdersVisibleTo(user) {
  // Customers can see only their own orders. Staff can see the full queue.
  const filter = user.role === 'user'
    ? { user: user.id }
    : {};

  return Order.find(filter)
    .populate('items.foodItem')
    .populate('user', 'fullname email phone')
    .sort({ createdAt: -1 });
}

async function handleConnection(socket) {
  // Personal rooms receive updates for one customer. Role rooms let the
  // kitchen and administrators receive the same operational updates.
  socket.join(`user:${socket.user.id}`);
  socket.join(`role:${socket.user.role}`);

  try {
    const orders = await getOrdersVisibleTo(socket.user);
    socket.emit('orders:snapshot', orders);
    socket.emit('realtime:ready', { connected: true });
  } catch {
    // The socket can still receive future updates when the initial query fails.
    socket.emit('realtime:ready', {
      connected: true,
      snapshot: false
    });
  }
}

function sendOrderEvent(eventName, order) {
  if (!socketServer || !order) return;

  const customerId = String(order.user?._id || order.user);

  socketServer
    .to('role:seller')
    .to('role:admin')
    .emit(eventName, order);

  socketServer
    .to(`user:${customerId}`)
    .emit(eventName, order);
}

function initializeSocket(httpServer, corsOrigin) {
  socketServer = new Server(httpServer, {
    cors: {
      origin: corsOrigin,
      credentials: true,
      methods: ['GET', 'POST']
    }
  });

  socketServer.use(authenticateConnection);
  socketServer.on('connection', handleConnection);

  return socketServer;
}

function emitOrderCreated(order) {
  sendOrderEvent('order:created', order);
}

function emitOrderUpdated(order) {
  sendOrderEvent('order:updated', order);
}

module.exports = {
  initializeSocket,
  emitOrderCreated,
  emitOrderUpdated
};
