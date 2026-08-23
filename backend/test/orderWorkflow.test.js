const test = require('node:test');
const assert = require('node:assert/strict');
const { ORDER_STATUSES, canTransition } = require('../src/utils/orderWorkflow');

test('order workflow allows only the intended forward transitions', () => {
  assert.deepEqual(ORDER_STATUSES, ['pending', 'accepted', 'preparing', 'ready', 'completed', 'cancelled']);
  assert.equal(canTransition('pending', 'accepted'), true);
  assert.equal(canTransition('accepted', 'preparing'), true);
  assert.equal(canTransition('preparing', 'ready'), true);
  assert.equal(canTransition('ready', 'completed'), true);
});

test('terminal, skipped, and reverse transitions are rejected', () => {
  assert.equal(canTransition('pending', 'ready'), false);
  assert.equal(canTransition('ready', 'preparing'), false);
  assert.equal(canTransition('completed', 'pending'), false);
  assert.equal(canTransition('cancelled', 'pending'), false);
  assert.equal(canTransition('unknown', 'pending'), false);
});
