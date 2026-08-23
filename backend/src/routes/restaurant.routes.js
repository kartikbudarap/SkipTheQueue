const express = require('express');
const restaurantController = require('../controllers/restaurant.controller');
const { auth, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();
const adminOnly = authorize('admin');

router.get('/', restaurantController.getRestaurant);
router.put(
  '/',
  auth,
  adminOnly,
  upload.single('logo'),
  restaurantController.updateRestaurant
);

module.exports = router;
