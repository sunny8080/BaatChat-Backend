import multer from 'multer';
import { extname } from 'path';
import ApiError from '../utils/ApiError.js';
import { BLOCKED_MIME_TYPES } from '../constant.js';

/**
 * Multer middleware for files that will be uploaded to Cloudinary.
 *
 * Files are kept in memory as buffers so they can be passed directly to a
 * Cloudinary upload stream without writing temporary files to disk.
 */
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Number(process.env.UPLOAD_FILE_SIZE),
  },
});

/**
 * Multer middleware for general chat file uploads.
 *
 * Files are kept in memory and rejected when their MIME type appears in the
 * blocked upload list.
 */
export const uploadFile = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    if (!BLOCKED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'Invalid file type'), false);
    }
  },
});

/**
 * Multer middleware for audio uploads that will be uploaded to Cloudinary.
 *
 * Files are kept in memory as buffers and only audio MIME types are accepted.
 */
export const uploadAudio = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Number(process.env.AUDIO_UPLOAD_FILE_SIZE),
  },

  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'audio/mpeg',
      'audio/mp3',
      'audio/wav',
      'audio/webm',
      'audio/ogg',
      'audio/aac',
      'audio/mp4',
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'Only audio files allowed'), false);
    }
  },
});

/**
 * Multer middleware for image uploads that will be uploaded to Cloudinary.
 *
 * Files are kept in memory as buffers and only image MIME types are accepted.
 */
export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Number(process.env.UPLOAD_FILE_SIZE),
  },

  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'Only jpeg, png allowed'), false);
    }
  },
});

const multerDiskStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    // directory where files will gets uploaded on the server
    cb(null, process.env.UPLOAD_FILE_DIR);
  },
  filename: (req, file, cb) => {
    // filename of file which will be saved in server
    const fileNameWithoutExtension = file.originalname
      .toLowerCase()
      .split(' ')
      .join('-')
      ?.split('.')[0];
    let fileExtension = extname(file.originalname);
    const uniqueName =
      fileNameWithoutExtension + '-' + Date.now() + Math.round(Math.random() * 1e5) + fileExtension;
    cb(null, uniqueName);
  },
});

/**
 * Multer middleware for uploads that should be written to local or server disk.
 *
 * Files are stored in `UPLOAD_FILE_DIR` using `multerDiskStorage`, which creates
 * a normalized unique filename while enforcing the configured upload size limit.
 */
export const uploadServer = multer({
  storage: multerDiskStorage,
  limits: {
    fileSize: Number(process.env.UPLOAD_FILE_SIZE),
  },
});
