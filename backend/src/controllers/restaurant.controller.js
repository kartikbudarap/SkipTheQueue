const Restaurant = require('../models/Restaurant');
const {
  deleteCloudinaryImage,
  deleteStoredImage,
  uploadImage
} = require('../services/image.service');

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
  let uploadedImage;
  let restaurantWasUpdated = false;

  try {
    const previousRestaurant = await Restaurant.findOne();
    const update = { ...req.body };

    if (req.file) {
      uploadedImage = await uploadImage(req.file, 'restaurant');
      update.logo = uploadedImage.url;
      update.logoPublicId = uploadedImage.publicId;
    }

    const restaurant = await Restaurant.findOneAndUpdate(
      {},
      update,
      { new: true, upsert: true, runValidators: true }
    );
    restaurantWasUpdated = true;

    const logoWasReplaced = req.file && previousRestaurant?.logo !== restaurant.logo;
    if (logoWasReplaced) {
      await deleteStoredImage({
        publicId: previousRestaurant?.logoPublicId,
        url: previousRestaurant?.logo
      }).catch((error) => {
        console.warn('Unable to remove previous restaurant logo:', error.message);
      });
    }

    return res.json({
      message: 'Restaurant information updated successfully',
      data: restaurant
    });
  } catch (error) {
    if (uploadedImage && !restaurantWasUpdated) {
      await deleteCloudinaryImage(uploadedImage.publicId).catch(() => {});
    }

    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: getValidationMessage(error) });
    }

    if (error.statusCode) {
      return res.status(error.statusCode).json({ error: error.message });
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
