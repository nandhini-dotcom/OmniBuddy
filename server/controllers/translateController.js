import asyncHandler from "../utils/asyncHandler.js";
import { translateText } from "../services/translationService.js";
import { AiError } from "../services/ai/http.js";

// POST /api/translate   body: { text, sourceLanguage, targetLanguage }
// The text is NOT stored anywhere.
export const translate = asyncHandler(async (req, res) => {
  try {
    const result = await translateText({
      ...req.body,
      preferred: req.user.aiProvider || "auto",
    });
    res.json({
      success: true,
      translation: result.translation,
      simulated: result.simulated,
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