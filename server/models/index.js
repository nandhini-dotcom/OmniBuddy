// Importing every model here makes sure MongoDB creates all collections and indexes at startup.
import User from "./User.js";
import Conversation from "./Conversation.js";
import Message from "./Message.js";
import Reminder from "./Reminder.js";
import Memory from "./Memory.js";
import UserDocument from "./UserDocument.js";
import ConnectedPlatform from "./ConnectedPlatform.js";
import PlatformIdentity from "./PlatformIdentity.js";
import AdminLog from "./AdminLog.js";
import SupportRequest from "./SupportRequest.js";
import WebhookEvent from "./WebhookEvent.js";
import Setting from "./Setting.js";

export {
  User,
  Conversation,
  Message,
  Reminder,
  Memory,
  UserDocument,
  ConnectedPlatform,
  PlatformIdentity,
  AdminLog,
  SupportRequest,
  WebhookEvent,
  Setting,
};