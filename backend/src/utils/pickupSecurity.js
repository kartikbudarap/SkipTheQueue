const crypto = require('crypto');

function getPickupSecret() {
  const secret = process.env.PICKUP_SECRET || process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('PICKUP_SECRET or JWT_SECRET must be configured');
  }

  return secret;
}

function getEncryptionKey() {
  return crypto
    .createHash('sha256')
    .update(getPickupSecret())
    .digest();
}

function hashCredential(value) {
  return crypto
    .createHmac('sha256', getPickupSecret())
    .update(String(value))
    .digest('hex');
}

function encryptCredential(value) {
  const initializationVector = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(
    'aes-256-gcm',
    getEncryptionKey(),
    initializationVector
  );

  const encrypted = Buffer.concat([
    cipher.update(String(value), 'utf8'),
    cipher.final()
  ]);

  return [initializationVector, cipher.getAuthTag(), encrypted]
    .map((part) => part.toString('base64url'))
    .join('.');
}

function decryptCredential(payload) {
  const [initializationVector, authenticationTag, encrypted] = String(payload)
    .split('.')
    .map((part) => Buffer.from(part, 'base64url'));

  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getEncryptionKey(),
    initializationVector
  );
  decipher.setAuthTag(authenticationTag);

  return Buffer.concat([
    decipher.update(encrypted),
    decipher.final()
  ]).toString('utf8');
}

function createPickupCredentials() {
  const pin = crypto.randomInt(100000, 1000000).toString();
  const token = crypto.randomBytes(32).toString('base64url');

  return {
    pin,
    token,
    codeHash: hashCredential(pin),
    tokenHash: hashCredential(token),
    credentialCiphertext: encryptCredential(JSON.stringify({ pin, token }))
  };
}

function safeMatch(candidate, expectedHash) {
  const actual = Buffer.from(hashCredential(candidate), 'hex');
  const expected = Buffer.from(expectedHash || '', 'hex');

  return actual.length === expected.length
    && crypto.timingSafeEqual(actual, expected);
}

module.exports = {
  createPickupCredentials,
  decryptCredential,
  hashCredential,
  safeMatch
};
