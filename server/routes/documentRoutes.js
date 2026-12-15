import { Router } from "express";
import {
  listDocuments,
  uploadDocument,
  startDocumentChat,
  deleteDocument,
} from "../controllers/documentController.js";
import { protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import validateObjectId from "../middleware/validateObjectId.js";
import { uploadSingleDocument } from "../middleware/upload.js";
import { aiLimiter, uploadLimiter } from "../middleware/rateLimiters.js";
import { documentChatSchema } from "../validators/documentValidators.js";

const router = Router();

// Every route below requires login. Login is checked BEFORE any file is read.
router.use(protect);

router.get("/", listDocuments);
router.post("/", uploadLimiter, uploadSingleDocument, uploadDocument);
router.post(
  "/:id/chat",
  validateObjectId(),
  aiLimiter,
  validate(documentChatSchema),
  startDocumentChat
);
router.delete("/:id", validateObjectId(), deleteDocument);

export default router;