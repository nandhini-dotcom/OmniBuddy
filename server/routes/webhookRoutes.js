import { Router } from "express";
import { telegramWebhook } from "../controllers/webhookController.js";
import { webhookLimiter } from "../middleware/rateLimiters.js";

const router = Router();

router.post("/telegram", webhookLimiter, telegramWebhook);

export default router;