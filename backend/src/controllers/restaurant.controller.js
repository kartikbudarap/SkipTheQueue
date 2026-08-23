const Restaurant = require('../models/Restaurant');
const { removeLocalUpload } = require('../utils/localUploads');

function getValidationMessage(error) {
  return Object.values(error.errors)
    .map((validationError) => validationError.message)
    .join(', ');
}

async function getRestaurant(req, res) {
  try {
    const restaurant = await Restaurant.getRestaurant();

    return res.json({
      message: 'Restaurant information retrieved successfully',
      data: restaurant
    });
  } catch {
    return res.status(500).json({
      error: 'Failed to retrieve restaurant information'
    });
  }
}

async function updateRestaurant(req, res) {
  try {
    const previousRestaurant = await Restaurant.findOne();
    const update = { ...req.body };

    if (req.file) {
      update.logo = `/uploads/${req.file.filename}`;
    }

    const restaurant = await Restaurant.findOneAndUpdate(
      {},
      update,
      { new: true, upsert: true, runValidators: true }
    );

    const logoWasReplaced = req.file && previousRestaurant?.logo !== restaurant.logo;
    if (logoWasReplaced) {
      await removeLocalUpload(previousRestaurant?.logo);
    }

    return res.json({
      message: 'Restaurant information updated successfully',
      data: restaurant
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: getValidationMessage(error) });
    }

    return res.status(500).json({
      error: 'Failed to update restaurant information'
    });
  }
}

module.exports = {
  getRestaurant,
  updateRestaurant
};
