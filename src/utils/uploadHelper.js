import multer from "multer";
import streamifier from "streamifier";
import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";
import ApiError from "./apiError.js";

dotenv.config();


cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});


const storage = multer.memoryStorage();


const DEFAULT_MAX_UPLOAD_SIZE = Number(
  process.env.MAX_UPLOAD_SIZE_BYTES || 2_000_000 
);

const DEFAULT_MAX_AVATAR_SIZE = Number(
  process.env.MAX_AVATAR_BYTES || DEFAULT_MAX_UPLOAD_SIZE
);

const DEFAULT_ALLOWED_IMAGE_TYPES =
  process.env.ALLOWED_IMAGE_TYPES?.split(",")
    .map((t) => t.trim())
    .filter(Boolean) || ["image/jpeg", "image/png", "image/webp"];


export function uploadSingle(fieldName = "file", options = {}) {
  const allowed = options.allowed ?? DEFAULT_ALLOWED_IMAGE_TYPES;
  const maxSize = options.maxSize ?? DEFAULT_MAX_UPLOAD_SIZE;

  const upload = multer({
    storage,
    limits: { fileSize: maxSize },
    fileFilter(req, file, cb) {
      if (!allowed.includes(file.mimetype)) {
        return cb(new ApiError("Invalid file type.", 400));
      }
      cb(null, true);
    },
  }).single(fieldName);

  return (req, res, next) =>
    upload(req, res, (err) => {
      if (err) return next(err);
      return next();
    });
}

export function uploadAvatar(options = {}) {
  return uploadSingle("avatar", {
    allowed: options.allowed ?? DEFAULT_ALLOWED_IMAGE_TYPES,
    maxSize: options.maxSize ?? DEFAULT_MAX_AVATAR_SIZE,
  });
}

export function uploadMessageImage(options = {}) {
  return uploadSingle("image", {
    allowed: options.allowed ?? DEFAULT_ALLOWED_IMAGE_TYPES,
    maxSize: options.maxSize ?? DEFAULT_MAX_UPLOAD_SIZE,
  });
}

export function uploadBufferToCloudinary(
  buffer,
  {
    folder = "chatapp/uploads",
    transformation = [{ width: 1600, crop: "limit" }],
    resource_type = "image",
  } = {}
) {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type, transformation },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result); 
      }
    );

    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
}

export async function deleteFromCloudinary(
  publicId,
  { resource_type = "image" } = {}
) {
  if (!publicId) return null;
  try {
    return await cloudinary.uploader.destroy(publicId, { resource_type });
  } catch (err) {
    console.error("Cloudinary delete error:", err);
    return null;
  }
}
