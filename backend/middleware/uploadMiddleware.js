import multer from 'multer';
import cloudinary from '../config/cloudinary.js';

// Keep files in memory, then stream to Cloudinary in the middleware below.
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) cb(null, true);
  else cb(new Error('Only image files are allowed'), false);
};

const multerUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

// Stream a memory buffer to Cloudinary, returns the upload result.
const streamUpload = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'everse', transformation: [{ width: 1200, height: 1200, crop: 'limit' }] },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    stream.end(buffer);
  });

// Wraps multer.single so that after parsing, the file is pushed to Cloudinary
// and req.file.path is set to the secure URL (matching the rest of the app's expectations).
const upload = {
  single: (field) => [
    multerUpload.single(field),
    async (req, res, next) => {
      try {
        if (!req.file) return next();
        // If Cloudinary isn't configured (dev), skip the upload gracefully.
        if (!process.env.CLOUDINARY_CLOUD_NAME) {
          req.file.path = '';
          return next();
        }
        const result = await streamUpload(req.file.buffer);
        req.file.path = result.secure_url;
        req.file.public_id = result.public_id;
        next();
      } catch (err) {
        next(err);
      }
    },
  ],
};

export default upload;
