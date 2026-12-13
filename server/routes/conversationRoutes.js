import { Router } from "express";
import {
  listConversations,
  createConversation,
  getConversation,
  renameConversation,
  deleteConversation,
  listMessages,
  addMessage,
  regenerate,
} from "../controllers/conversationController.js";
import { protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import validateObjectId from "../middleware/validateObjectId.js";
import { aiLimiter } from "../middleware/rateLimiters.js";
import {
  createConversationSchema,
  renameConversationSchema,
  addMessageSchema,
  listConversationsQuerySchema,
  listMessagesQuerySchema,
} from "../validators/conversationValidators.js";

const router = Router();

// Every route below requires login
router.use(protect);

router.get("/", validate(listConversationsQuerySchema, "query"), listConversations);
router.post("/", validate(createConversationSchema), createConversation);

router.get("/:id", validateObjectId(), getConversation);
router.patch("/:id", validateObjectId(), validate(renameConversationSchema), renameConversation);
router.delete("/:id", validateObjectId(), deleteConversation);

router.get(
  "/:id/messages",
  validateObjectId(),
  validate(listMessagesQuerySchema, "query"),
  listMessages
);
router.post(
  "/:id/messages",
  validateObjectId(),
  aiLimiter,
  validate(addMessageSchema),
  addMessage
);
router.post("/:id/regenerate", validateObjectId(), aiLimiter, regenerate);

export default router;