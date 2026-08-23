const DEFAULT_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173'
];

function getConfiguredOrigins() {
  return String(process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const allowedOrigins = new Set([
  ...getConfiguredOrigins(),
  ...DEFAULT_ORIGINS
]);

function corsOrigin(origin, callback) {
  const requestHasNoBrowserOrigin = !origin;
  const originIsAllowed = allowedOrigins.has(origin);

  if (requestHasNoBrowserOrigin || originIsAllowed) {
    return callback(null, true);
  }

  return callback(new Error(`Origin ${origin} is not allowed by CORS`));
}

module.exports = { corsOrigin };
