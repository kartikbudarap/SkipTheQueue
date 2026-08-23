const FoodItem = require('../models/FoodItem');
const { removeLocalUpload } = require('../utils/localUploads');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildFoodItemFilter(query) {
  const filter = {};

  if (query.category && query.category !== 'all') {
    const category = escapeRegex(String(query.category).slice(0, 50));
    filter.category = new RegExp(category, 'i');
  }

  if (query.search) {
    const search = escapeRegex(String(query.search).slice(0, 100));
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }

  if (query.available !== undefined) {
    filter.isAvailable = query.available === 'true';
  }

  return filter;
}

function getValidationMessage(error) {
  return Object.values(error.errors)
    .map((validationError) => validationError.message)
    .join(', ');
}

function addUploadedImage(data, file) {
  if (file) {
    data.image = `/uploads/${file.filename}`;
  }
}

function convertPriceToNumber(data) {
  if (data.price) {
    data.price = Number.parseFloat(data.price);
  }
}

async function getFoodItems(req, res) {
  try {
    const filter = buildFoodItemFilter(req.query);
    const foodItems = await FoodItem.find(filter).sort({ createdAt: -1 });

    return res.json({
      message: 'Food items retrieved successfully',
      data: foodItems
    });
  } catch {
    return res.status(500).json({ error: 'Failed to retrieve food items' });
  }
}

async function getFoodItemById(req, res) {
  try {
    const foodItem = await FoodItem.findById(req.params.id);

    if (!foodItem) {
      return res.status(404).json({ error: 'Food item not found' });
    }

    return res.json({
      message: 'Food item retrieved successfully',
      data: foodItem
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid food item ID' });
    }

    return res.status(500).json({ error: 'Failed to retrieve food item' });
  }
}

async function createFoodItem(req, res) {
  try {
    const foodData = { ...req.body };
    addUploadedImage(foodData, req.file);
    convertPriceToNumber(foodData);

    const foodItem = new FoodItem(foodData);
    await foodItem.save();

    return res.status(201).json({
      message: 'Food item created successfully',
      data: foodItem
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: getValidationMessage(error) });
    }

    return res.status(500).json({ error: 'Failed to create food item' });
  }
}

async function updateFoodItem(req, res) {
  try {
    const existingItem = await FoodItem.findById(req.params.id);
    if (!existingItem) {
      return res.status(404).json({ error: 'Food item not found' });
    }

    const updateData = { ...req.body };
    addUploadedImage(updateData, req.file);
    convertPriceToNumber(updateData);

    const foodItem = await FoodItem.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!foodItem) {
      return res.status(404).json({ error: 'Food item not found' });
    }

    const imageWasReplaced = req.file && existingItem.image !== foodItem.image;
    if (imageWasReplaced) {
      await removeLocalUpload(existingItem.image);
    }

    return res.json({
      message: 'Food item updated successfully',
      data: foodItem
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: getValidationMessage(error) });
    }

    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid food item ID' });
    }

    return res.status(500).json({ error: 'Failed to update food item' });
  }
}

async function deleteFoodItem(req, res) {
  try {
    const foodItem = await FoodItem.findByIdAndDelete(req.params.id);

    if (!foodItem) {
      return res.status(404).json({ error: 'Food item not found' });
    }

    await removeLocalUpload(foodItem.image);
    return res.json({ message: 'Food item deleted successfully' });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid food item ID' });
    }

    return res.status(500).json({ error: 'Failed to delete food item' });
  }
}

async function getCategories(req, res) {
  try {
    const categories = await FoodItem.distinct('category');

    return res.json({
      message: 'Categories retrieved successfully',
      data: categories.filter(Boolean)
    });
  } catch {
    return res.status(500).json({ error: 'Failed to retrieve categories' });
  }
}

module.exports = {
  getFoodItems,
  getFoodItemById,
  createFoodItem,
  updateFoodItem,
  deleteFoodItem,
  getCategories
};
