const test = require('node:test');
const assert = require('node:assert/strict');

process.env.PICKUP_SECRET = 'test-only-pickup-secret-with-sufficient-entropy';
const { createPickupCredentials, decryptCredential, safeMatch } = require('../src/utils/pickupSecurity');

test('pickup credentials round-trip through authenticated encryption', () => {
  const credentials = createPickupCredentials();
  const decrypted = JSON.parse(decryptCredential(credentials.credentialCiphertext));
  assert.match(credentials.pin, /^\d{6}$/);
  assert.equal(decrypted.pin, credentials.pin);
  assert.equal(decrypted.token, credentials.token);
});

test('pickup hashes match valid credentials and reject invalid credentials', () => {
  const credentials = createPickupCredentials();
  assert.equal(safeMatch(credentials.pin, credentials.codeHash), true);
  assert.equal(safeMatch(credentials.token, credentials.tokenHash), true);
  assert.equal(safeMatch('000000', credentials.codeHash), false);
  assert.equal(safeMatch('wrong-token', credentials.tokenHash), false);
});
