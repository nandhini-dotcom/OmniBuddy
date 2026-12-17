import multer from "multer";
import AppError from "../utils/AppError.js";
import { IMAGE_LIMITS } from "../config/images.js";

const MAX_MB = IMAGE_LIMITS.maxFileBytes / (1024 * 1024);

const upload = multer({
  // Memory storage: the image is never written to disk
  storage: multer.memoryStorage(),
  limits: {
    fileSize: IMAGE_LIMITS.maxFileBytes,
    files: 1,
    fields: 5,
    fieldSize: 64 * 1024, // the question and the short conversation history
  },
});

// Accepts ONE image in the form field called "image"
export const uploadSingleImage = (req, res, next) => {
  upload.single("image")(req, res, (error) => {
    if (!error) return next();

    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return next(new AppError(`The image is too large. The limit is ${MAX_MB} MB.`, 413));
      }
      return next(new AppError("The upload could not be read. Please try again.", 400));
    }
    return next(error);
  });
};