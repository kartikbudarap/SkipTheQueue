const cors = require('cors');
const express = require('express');
const path = require('path');

const { corsOrigin } = require('./config/cors');
const paymentController = require('./controllers/payment.controller');
const { auth, authorize } = require('./middleware/auth');
const { securityHeaders } = require('./middleware/security');
const authRoutes = require('./routes/auth.routes');
const foodItemRoutes = require('./routes/food-items.routes');
const orderRoutes = require('./routes/orders.routes');
const paymentRoutes = require('./routes/payment.routes');
const restaurantRoutes = require('./routes/restaurant.routes');
const userRoutes = require('./routes/users.routes');
const { initDemo } = require('./scripts/initDemo');

const app = express();

const corsOptions = {
  origin: corsOrigin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

function healthCheck(req, res) {
  return res.json({
    status: 'OK',
    message: 'Food Ordering API is running',
    timestamp: new Date().toISOString()
  });
}

async function initializeDemoData(req, res) {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(404).json({ error: 'Route not found' });
    }

    const result = await initDemo({ manageConnection: false });
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

function handleUnexpectedError(error, req, res, next) {
  const message = process.env.NODE_ENV === 'production'
    ? 'Something went wrong!'
    : error.message;

  return res.status(500).json({ error: message });
}

function handleUnknownRoute(req, res) {
  return res.status(404).json({
    error: 'Route not found',
    path: req.originalUrl,
    method: req.method,
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
}

// Global application middleware
app.disable('x-powered-by');
app.use(securityHeaders);
app.use(cors(corsOptions));

// Razorpay verifies the original request bytes, so this route must be defined
// before express.json() converts the body into a JavaScript object.
app.post(
  '/api/payment/razorpay/webhook',
  express.raw({ type: 'application/json', limit: '256kb' }),
  paymentController.handleRazorpayWebhook
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
// Keep legacy local image URLs working; new uploads are stored in Cloudinary.
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// API routes
app.use('/api/payment', paymentRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/food-items', foodItemRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/restaurant', restaurantRoutes);
app.use('/api/users', userRoutes);

app.get('/api/health', healthCheck);
app.post('/api/init-demo', auth, authorize('admin'), initializeDemoData);

// Error and 404 handlers must always be registered last.
app.use(handleUnexpectedError);
app.use(handleUnknownRoute);

module.exports = app;
