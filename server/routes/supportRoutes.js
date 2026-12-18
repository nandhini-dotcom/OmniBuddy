import { Router } from "express";
import { createRequest, listMyRequests } from "../controllers/supportController.js";
import { protect } from "../middleware/auth.js";
import { supportLimiter } from "../middleware/rateLimiters.js";
import validate from "../middleware/validate.js";
import { createSupportSchema } from "../validators/supportValidators.js";

const router = Router();

router.use(protect);

router.get("/", listMyRequests);
router.post("/", supportLimiter, validate(createSupportSchema), createRequest);

export default router;