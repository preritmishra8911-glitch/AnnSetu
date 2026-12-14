const cloudinary = require('cloudinary').v2;

const enabled = !!process.env.CLOUDINARY_CLOUD_NAME;
if (enabled) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

// returns an image url, or null when Cloudinary isn't configured
exports.uploadImage = (buffer) =>
  new Promise((resolve, reject) => {
    if (!enabled) return resolve(null);
    cloudinary.uploader
      .upload_stream({ folder: 'annsetu' }, (err, result) => (err ? reject(err) : resolve(result.secure_url)))
      .end(buffer);
  });
