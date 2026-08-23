const express = require('express');
const orderAnalyticsController = require('../controllers/order-analytics.controller');
const orderController = require('../controllers/order.controller');
const pickupController = require('../controllers/pickup.controller');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();
const customerOnly = authorize('user');
const staffOnly = authorize('seller', 'admin');
const adminOnly = authorize('admin');

// Staff reporting routes must come before /:id.
router.get('/', auth, orderController.getOrders);
router.get('/stats/overview', auth, staffOnly, orderAnalyticsController.getOrderStats);
router.get(
  '/analytics/overview',
  auth,
  adminOnly,
  orderAnalyticsController.getAnalytics
);
router.get('/reports/rows', auth, adminOnly, orderAnalyticsController.getReportRows);

// Pickup workflow
router.get('/:id/pickup-pass', auth, customerOnly, pickupController.getPickupPass);
router.post(
  '/:id/pickup-pass/reissue',
  auth,
  staffOnly,
  pickupController.reissuePickupPass
);
router.post('/:id/verify-pickup', auth, staffOnly, pickupController.verifyPickup);

// Individual order operations
router.get('/:id', auth, orderController.getOrderById);
router.post('/', auth, orderController.createOrder);
router.patch('/:id/status', auth, staffOnly, orderController.updateOrderStatus);

module.exports = router;
