import { Router } from "express";
import { translate } from "../controllers/translateController.js";
import { protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { aiLimiter } from "../middleware/rateLimiters.js";
import { translateSchema } from "../validators/translateValidators.js";

const router = Router();

router.post("/", protect, aiLimiter, validate(translateSchema), translate);

export default router;