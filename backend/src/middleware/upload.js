const multer = require('multer');

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif'
]);

function acceptImageFilesOnly(req, file, done) {
  const isSupportedImage = ALLOWED_IMAGE_TYPES.has(file.mimetype);

  if (!isSupportedImage) {
    return done(new Error('Only image files are allowed!'), false);
  }

  return done(null, true);
}

const upload = multer({
  // Files stay in memory only until the controller streams them to Cloudinary.
  storage: multer.memoryStorage(),
  fileFilter: acceptImageFilesOnly,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1
  }
});

module.exports = upload;
