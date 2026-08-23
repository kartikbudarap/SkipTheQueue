const express = require('express');
const foodItemController = require('../controllers/food-item.controller');
const { auth, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();
const adminOnly = authorize('admin');

// Public menu
router.get('/', foodItemController.getFoodItems);
router.get('/data/categories', foodItemController.getCategories);
router.get('/:id', foodItemController.getFoodItemById);

// Admin menu management
router.post(
  '/',
  auth,
  adminOnly,
  upload.single('image'),
  foodItemController.createFoodItem
);
router.put(
  '/:id',
  auth,
  adminOnly,
  upload.single('image'),
  foodItemController.updateFoodItem
);
router.delete('/:id', auth, adminOnly, foodItemController.deleteFoodItem);

module.exports = router;
