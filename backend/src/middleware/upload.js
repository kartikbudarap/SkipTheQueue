const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const UPLOADS_DIRECTORY = path.resolve(__dirname, '../../uploads');

const EXTENSION_BY_MIME_TYPE = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif'
};

function ensureUploadsDirectoryExists() {
  if (!fs.existsSync(UPLOADS_DIRECTORY)) {
    fs.mkdirSync(UPLOADS_DIRECTORY, { recursive: true });
  }
}

function createUniqueFilename(file) {
  const extension = EXTENSION_BY_MIME_TYPE[file.mimetype];

  if (!extension) {
    throw new Error('Only JPEG, PNG, WebP, and GIF images are allowed');
  }

  const randomPart = crypto.randomBytes(8).toString('hex');
  return `${file.fieldname}-${Date.now()}-${randomPart}${extension}`;
}

function acceptImageFilesOnly(req, file, done) {
  const isSupportedImage = Boolean(EXTENSION_BY_MIME_TYPE[file.mimetype]);

  if (!isSupportedImage) {
    return done(new Error('Only image files are allowed!'), false);
  }

  return done(null, true);
}

ensureUploadsDirectoryExists();

const storage = multer.diskStorage({
  destination(req, file, done) {
    done(null, UPLOADS_DIRECTORY);
  },
  filename(req, file, done) {
    try {
      done(null, createUniqueFilename(file));
    } catch (error) {
      done(error);
    }
  }
});

const upload = multer({
  storage,
  fileFilter: acceptImageFilesOnly,
  limits: {
    fileSize: MAX_FILE_SIZE
  }
});

module.exports = upload;
