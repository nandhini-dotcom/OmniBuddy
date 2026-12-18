import { Router } from "express";
import {
  listPlatforms,
  startTelegramLink,
  disconnectTelegram,
} from "../controllers/platformController.js";
import { protect } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimiters.js";

const router = Router();

// Every route below requires login
router.use(protect);

router.get("/", listPlatforms);
router.post("/telegram/link", authLimiter, startTelegramLink);
router.delete("/telegram", disconnectTelegram);

export default router;