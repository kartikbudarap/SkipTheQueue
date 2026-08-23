const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const FoodItem = require('../src/models/FoodItem');
const { priceOrderItems } = require('../src/utils/orderPricing');

const withFoodItems = async (items, operation) => {
  const originalFind = FoodItem.find;
  FoodItem.find = async () => items;
  try {
    return await operation();
  } finally {
    FoodItem.find = originalFind;
  }
};

test('pricing uses database values instead of client-supplied prices', async () => {
  const id = new mongoose.Types.ObjectId();
  const result = await withFoodItems(
    [{ _id: id, name: 'Masala Dosa', price: 80, isAvailable: true }],
    () => priceOrderItems([{ foodItem: id, quantity: 2, price: 1 }])
  );
  assert.equal(result.totalPaise, 16000);
  assert.equal(result.total, 160);
  assert.equal(result.items[0].price, 80);
});

test('pricing rejects invalid quantities and unavailable items', async () => {
  const id = new mongoose.Types.ObjectId();
  await assert.rejects(() => priceOrderItems([{ foodItem: id, quantity: 0 }]), /integer between 1 and 50/);
  await assert.rejects(
    () => withFoodItems([{ _id: id, name: 'Samosa', price: 30, isAvailable: false }], () => priceOrderItems([{ foodItem: id, quantity: 2 }])),
    /not available/
  );
});

test('pricing enforces the minimum order amount', async () => {
  const id = new mongoose.Types.ObjectId();
  await assert.rejects(
    () => withFoodItems([{ _id: id, name: 'Tea', price: 20, isAvailable: true }], () => priceOrderItems([{ foodItem: id, quantity: 1 }])),
    /Minimum order amount/
  );
});
