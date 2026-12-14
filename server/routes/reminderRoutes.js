import { Router } from "express";
import {
  listReminders,
  createReminder,
  updateReminder,
  deleteReminder,
  listDueReminders,
  acknowledgeReminders,
} from "../controllers/reminderController.js";
import { protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import validateObjectId from "../middleware/validateObjectId.js";
import {
  createReminderSchema,
  updateReminderSchema,
  listRemindersQuerySchema,
  acknowledgeSchema,
} from "../validators/reminderValidators.js";

const router = Router();

// Every route below requires login
router.use(protect);

router.get("/", validate(listRemindersQuerySchema, "query"), listReminders);
router.post("/", validate(createReminderSchema), createReminder);

// These two must come BEFORE the "/:id" routes
router.get("/due", listDueReminders);
router.post("/ack", validate(acknowledgeSchema), acknowledgeReminders);

router.patch("/:id", validateObjectId(), validate(updateReminderSchema), updateReminder);
router.delete("/:id", validateObjectId(), deleteReminder);

export default router;