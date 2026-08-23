const test = require('node:test');
const assert = require('node:assert/strict');
const { authorize } = require('../src/middleware/auth');
const orderController = require('../src/controllers/order.controller');
const authController = require('../src/controllers/auth.controller');
const emailService = require('../src/services/email.service');
const User = require('../src/models/User');
const bcrypt = require('bcryptjs');

const responseRecorder = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; }
});

test('role middleware returns 403 for an unauthorized role', () => {
  const req = { user: { role: 'user' } };
  const res = responseRecorder();
  let nextCalled = false;
  authorize('admin')(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 403);
});

test('role middleware allows an authorized role', () => {
  const req = { user: { role: 'seller' } };
  const res = responseRecorder();
  let nextCalled = false;
  authorize('seller', 'admin')(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
});

test('direct unpaid order creation is disabled', async () => {
  const res = responseRecorder();
  await orderController.createOrder({}, res);
  assert.equal(res.statusCode, 403);
  assert.match(res.body.error, /verified payment flow/i);
});

test('public registration always creates a student role', async () => {
  process.env.JWT_SECRET = 'test-only-jwt-secret-with-sufficient-entropy';
  const originals = {
    findOne: User.findOne,
    save: User.prototype.save,
    consumeOTP: emailService.consumeOTP,
    hash: bcrypt.hash
  };
  let savedUser;
  User.findOne = async () => null;
  User.prototype.save = async function saveForTest() { savedUser = this; return this; };
  emailService.consumeOTP = async () => true;
  bcrypt.hash = async () => 'hashed-password';

  try {
    const req = { body: { fullname: 'Student', email: 'student@example.com', password: 'secret12', role: 'admin', otp: '123456' } };
    const res = responseRecorder();
    await authController.register(req, res);
    assert.equal(res.statusCode, 201);
    assert.equal(savedUser.role, 'user');
    assert.equal(res.body.user.role, 'user');
  } finally {
    User.findOne = originals.findOne;
    User.prototype.save = originals.save;
    emailService.consumeOTP = originals.consumeOTP;
    bcrypt.hash = originals.hash;
  }
});
