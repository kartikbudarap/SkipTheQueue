const http = require('http');
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = require('./src/app');
const { corsOrigin } = require('./src/config/cors');
const connectToDatabase = require('./src/config/db');
const { initializeSocket } = require('./src/realtime/socket');

const PORT = process.env.PORT || 5000;

function validateEnvironment() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be configured before the server starts');
  }

  const secretIsTooShort = process.env.NODE_ENV === 'production'
    && process.env.JWT_SECRET.length < 32;

  if (secretIsTooShort) {
    throw new Error('JWT_SECRET must contain at least 32 characters in production');
  }
}

async function startServer() {
  validateEnvironment();
  await connectToDatabase();

  const httpServer = http.createServer(app);
  initializeSocket(httpServer, corsOrigin);

  httpServer.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});
