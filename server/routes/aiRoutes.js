import { Router } from "express";
import { listProviders } from "../controllers/aiController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.get("/providers", protect, listProviders);

export default router;