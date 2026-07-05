import { v2 as cloudinary } from 'cloudinary';
import ApiError from '../utils/ApiError.js';

/**
 * Configures the Cloudinary SDK with credentials from environment variables.
 *
 * @returns {void}
 */
export const cloudinaryConnect = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
};

/**
 * Uploads a file buffer to Cloudinary and applies image optimizations when applicable.
 *
 * @param {object} params - Upload options.
 * @param {Express.Multer.File} params.file - File object containing a buffer and MIME type.
 * @param {string} params.fileName - Cloudinary public ID to assign to the uploaded file.
 * @param {string} params.folder - Cloudinary folder where the file should be stored.
 * @param {number} [params.width] - Optional maximum image width.
 * @param {number} [params.height] - Optional maximum image height.
 * @param {string|number} [params.quality] - Optional image quality setting.
 * @returns {Promise<object>} Resolves with the Cloudinary upload result.
 * @throws {ApiError} Rejects when Cloudinary upload fails.
 */
export const uploadToCloudinary = ({ file, fileName, folder, width, height, quality }) => {
  const options = {
    folder,
    public_id: fileName,
  };

  const mimeType = file.mimetype;
  if (mimeType.startsWith('image/')) {
    options.resource_type = 'image';
  } else if (mimeType.startsWith('video/') || mimeType.startsWith('audio/')) {
    options.resource_type = 'video';
  } else {
    options.resource_type = 'raw';
  }

  // Only apply image optimization if it's an image
  if (file.mimetype.startsWith('image/')) {
    options.quality = quality || 'auto'; // auto compress
    options.fetch_format = 'auto'; // webp/avif conversion
    options.crop = 'limit'; // maintain aspect ratio

    if (width) options.width = width; // resize
    if (height) options.height = height;
  }

  if (file.mimetype.startsWith('video/')) {
    options.quality = quality || 'auto'; // auto compress
    options.fetch_format = 'auto';
  }

  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(options, (error, result) => {
        if (error) {
          reject(new ApiError(500, 'Failed to upload file'));
        }
        resolve(result);
      })
      .end(file.buffer);
  });
};

/**
 * Builds a Cloudinary thumbnail URL for a video or other uploaded resource.
 *
 * @param {string} public_id - Cloudinary public ID for the uploaded resource.
 * @param {string} resource_type - Cloudinary resource type, such as image, video, or raw.
 * @returns {string} URL for a JPG thumbnail generated near the start of the resource.
 */
export const generateThumbnailUrl = (public_id, resource_type) => {
  return cloudinary.url(public_id, {
    resource_type,
    format: 'jpg',
    start_offset: 1,
  });
};

/**
 * Uploads a remote file URL to Cloudinary and optionally applies image optimization.
 *
 * @param {object} params - Remote upload options.
 * @param {string} params.fileUrl - Public URL to fetch and upload.
 * @param {string} params.fileName - Cloudinary public ID to assign to the uploaded file.
 * @param {string} params.folder - Cloudinary folder where the file should be stored.
 * @param {number} [params.width] - Optional maximum image width.
 * @param {number} [params.height] - Optional maximum image height.
 * @param {string|number} [params.quality] - Optional image quality setting.
 * @param {string} [params.type] - File category used to decide whether image transforms apply.
 * @returns {Promise<object>} Resolves with the Cloudinary upload result.
 */
export const uploadToCloudinaryFromUrl = async ({
  fileUrl,
  fileName,
  folder,
  width,
  height,
  quality,
  type,
}) => {
  const options = {
    folder,
    public_id: fileName,
    resource_type: 'auto',
  };

  if (type === 'image') {
    options.quality = quality || 'auto';
    options.fetch_format = 'auto';
    options.crop = 'limit';

    if (width) options.width = width;
    if (height) options.height = height;
  }

  return await cloudinary.uploader.upload(fileUrl, options);
};
