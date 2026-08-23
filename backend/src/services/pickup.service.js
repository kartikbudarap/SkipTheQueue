const {
  createPickupCredentials,
  safeMatch
} = require('../utils/pickupSecurity');

const PICKUP_TTL_SECONDS = Number(process.env.PICKUP_TTL_SECONDS || 1800);

function issuePickupCredentials(order) {
  const credentials = createPickupCredentials();

  order.pickup = {
    codeHash: credentials.codeHash,
    tokenHash: credentials.tokenHash,
    credentialCiphertext: credentials.credentialCiphertext,
    expiresAt: new Date(Date.now() + PICKUP_TTL_SECONDS * 1000),
    verifiedAt: undefined,
    verifiedBy: undefined
  };
}

function pickupCredentialIsValid(pin, token, pickup) {
  if (pin) {
    const hasValidPinFormat = /^\d{6}$/.test(pin);
    return hasValidPinFormat && safeMatch(pin, pickup.codeHash);
  }

  return safeMatch(token, pickup.tokenHash);
}

module.exports = {
  issuePickupCredentials,
  pickupCredentialIsValid
};
