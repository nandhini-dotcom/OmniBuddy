import { Router } from "express";
import {
  deleteUser,
  forceUserLogout,
  getUserDetails,
  listUsers,
  setUserStatus,
} from "../controllers/adminUserController.js";
import {
  getAiConfig,
  getFeatures,
  getHealth,
  getLogs,
  getOverview,
  getPlatforms,
  getUsage,
  setFeatures,
  testAiProvider,
} from "../controllers/adminSystemController.js";
import { listReports, updateReport } from "../controllers/adminReportController.js";
import { protect, restrictTo } from "../middleware/auth.js";
import { adminLimiter, authLimiter } from "../middleware/rateLimiters.js";
import validate from "../middleware/validate.js";
import validateObjectId from "../middleware/validateObjectId.js";
import {
  aiTestSchema,
  deleteUserSchema,
  featuresSchema,
  listUsersQuerySchema,
  logsQuerySchema,
  reportsQuerySchema,
  updateReportSchema,
  userStatusSchema,
} from "../validators/adminValidators.js";

const router = Router();

// EVERY admin route: logged in, role "admin", and rate limited. Checked in this order.
router.use(protect, restrictTo("admin"), adminLimiter);

router.get("/overview", getOverview);
router.get("/usage", getUsage);
router.get("/platforms", getPlatforms);
router.get("/health", getHealth);
router.get("/logs", validate(logsQuerySchema, "query"), getLogs);

router.get("/ai", getAiConfig);
router.post("/ai/test", validate(aiTestSchema), testAiProvider);

router.get("/features", getFeatures);
router.patch("/features", validate(featuresSchema), setFeatures);

router.get("/users", validate(listUsersQuerySchema, "query"), listUsers);
router.get("/users/:id", validateObjectId(), getUserDetails);
router.patch("/users/:id/status", validateObjectId(), validate(userStatusSchema), setUserStatus);
router.post("/users/:id/logout", validateObjectId(), forceUserLogout);
router.delete("/users/:id", validateObjectId(), authLimiter, validate(deleteUserSchema), deleteUser);

router.get("/reports", validate(reportsQuerySchema, "query"), listReports);
router.patch("/reports/:id", validateObjectId(), validate(updateReportSchema), updateReport);

export default router;