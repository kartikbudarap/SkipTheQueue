const fs = require('fs/promises');
const path = require('path');

const UPLOADS_DIRECTORY = path.resolve(__dirname, '../../uploads');

async function removeLocalUpload(publicPath) {
  const isLocalUpload = String(publicPath || '').startsWith('/uploads/');
  if (!isLocalUpload) return;

  const filename = path.basename(publicPath);
  const filePath = path.resolve(UPLOADS_DIRECTORY, filename);

  // Never delete anything outside the uploads directory.
  if (path.dirname(filePath) !== UPLOADS_DIRECTORY) return;

  try {
    await fs.unlink(filePath);
  } catch (error) {
    // A missing old image already has the desired result.
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
}

module.exports = { removeLocalUpload };
