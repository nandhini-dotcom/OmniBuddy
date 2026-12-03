import { Router } from "express";
import {
  getProfile,
  updateProfile,
  changePassword,
  deleteAccount,
} from "../controllers/userController.js";
import { protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { authLimiter } from "../middleware/rateLimiters.js";
import {
  updateProfileSchema,
  changePasswordSchema,
  deleteAccountSchema,
} from "../validators/userValidators.js";

const router = Router();

// Every route below requires login
router.use(protect);

router.get("/me", getProfile);
router.patch("/me", validate(updateProfileSchema), updateProfile);
router.post("/me/password", authLimiter, validate(changePasswordSchema), changePassword);
router.delete("/me", authLimiter, validate(deleteAccountSchema), deleteAccount);

export default router;