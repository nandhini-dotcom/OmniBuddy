import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { detectImageType } from "../utils/imageType.js";
import { describeImage } from "../services/imageService.js";
import { AiError } from "../services/ai/http.js";

// POST /api/images/analyze   (multipart form: image + question + optional history)
// The image and the answer are NOT stored anywhere.
export const analyzeImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError("Choose an image to upload.", 400);

  // The real type comes from the file's own first bytes
  const mimeType = detectImageType(req.file.buffer);
  if (!mimeType) {
    throw new AppError("Unsupported image. Use a JPG, PNG, WebP or GIF image.", 400);
  }

  try {
    const result = await describeImage({
      user: req.user,
      image: { mimeType, data: req.file.buffer.toString("base64") },
      question: req.body.question,
      history: req.body.history,
    });

    res.json({
      success: true,
      answer: result.content,
      simulated: result.simulated,
      provider: result.providerLabel,
    });
  } catch (error) {
    if (error instanceof AiError) {
      console.error(`[ai] ${error.logDetail || error.message}`);
      return res.status(502).json({ success: false, message: error.message });
    }
    throw error;
  }
  return undefined;
});