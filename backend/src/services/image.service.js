const { cloudinary, cloudinaryIsConfigured } = require('../config/cloudinary');
const { removeLocalUpload } = require('../utils/localUploads');

const ROOT_FOLDER = 'campus-canteen';

function configurationError() {
  const error = new Error(
    'Cloudinary is not configured. Add CLOUDINARY_URL or the Cloudinary credentials.'
  );
  error.statusCode = 503;
  return error;
}

function uploadImage(file, folder) {
  if (!file?.buffer) return Promise.resolve(null);
  if (!cloudinaryIsConfigured()) return Promise.reject(configurationError());

  return new Promise((resolve, reject) => {
    const upload = cloudinary.uploader.upload_stream(
      {
        folder: `${ROOT_FOLDER}/${folder}`,
        resource_type: 'image',
        unique_filename: true,
        overwrite: false
      },
      (error, result) => {
        if (error) return reject(error);

        return resolve({
          url: result.secure_url,
          publicId: result.public_id
        });
      }
    );

    upload.end(file.buffer);
  });
}

async function deleteCloudinaryImage(publicId) {
  if (!publicId) return;
  if (!cloudinaryIsConfigured()) throw configurationError();

  await cloudinary.uploader.destroy(publicId, {
    resource_type: 'image',
    invalidate: true
  });
}

async function deleteStoredImage({ publicId, url } = {}) {
  if (publicId) {
    await deleteCloudinaryImage(publicId);
    return;
  }

  // Backward compatibility for images uploaded before Cloudinary was enabled.
  await removeLocalUpload(url);
}

module.exports = {
  deleteCloudinaryImage,
  deleteStoredImage,
  uploadImage
};
