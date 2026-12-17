import { Router } from "express";
import { analyzeImage } from "../controllers/imageController.js";
import { protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { uploadSingleImage } from "../middleware/uploadImage.js";
import { aiLimiter, uploadLimiter } from "../middleware/rateLimiters.js";
import { analyzeImageSchema } from "../validators/imageValidators.js";

const router = Router();

// Login is checked BEFORE any image is read
router.post(
  "/analyze",
  protect,
  uploadLimiter,
  aiLimiter,
  uploadSingleImage,
  validate(analyzeImageSchema),
  analyzeImage
);

export default router;