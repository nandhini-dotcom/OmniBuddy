import { Router } from "express";
import {
  listMemories,
  createMemory,
  deleteMemory,
  deleteAllMemories,
} from "../controllers/memoryController.js";
import { protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import validateObjectId from "../middleware/validateObjectId.js";
import { createMemorySchema } from "../validators/memoryValidators.js";

const router = Router();

// Every route below requires login
router.use(protect);

router.get("/", listMemories);
router.post("/", validate(createMemorySchema), createMemory);
router.delete("/", deleteAllMemories);
router.delete("/:id", validateObjectId(), deleteMemory);

export default router;