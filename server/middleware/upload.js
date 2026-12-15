import multer from "multer";
import AppError from "../utils/AppError.js";
import { DOCUMENT_LIMITS } from "../config/documents.js";

const MAX_MB = DOCUMENT_LIMITS.maxFileBytes / (1024 * 1024);

const upload = multer({
  // Memory storage: the file is never written to disk, so it can never be run
  storage: multer.memoryStorage(),
  limits: {
    fileSize: DOCUMENT_LIMITS.maxFileBytes,
    files: 1,
    fields: 5,
    fieldSize: 4096,
  },
});

// Accepts ONE file in the form field called "file"
export const uploadSingleDocument = (req, res, next) => {
  upload.single("file")(req, res, (error) => {
    if (!error) return next();

    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return next(new AppError(`The file is too large. The limit is ${MAX_MB} MB.`, 413));
      }
      return next(new AppError("The upload could not be read. Please try again.", 400));
    }
    return next(error);
  });
};