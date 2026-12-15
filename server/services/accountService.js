import User from "../models/User.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Reminder from "../models/Reminder.js";
import Memory from "../models/Memory.js";
import UserDocument from "../models/UserDocument.js";
import ConnectedPlatform from "../models/ConnectedPlatform.js";
import PlatformIdentity from "../models/PlatformIdentity.js";
import SupportRequest from "../models/SupportRequest.js";

// Deletes a user and everything that belongs to them.
// The user record goes last, so if something fails the person can simply try again.
export const deleteUserAndData = async (userId) => {
  await Promise.all([
    Message.deleteMany({ user: userId }),
    Conversation.deleteMany({ user: userId }),
    Reminder.deleteMany({ user: userId }),
    Memory.deleteMany({ user: userId }),
    UserDocument.deleteMany({ user: userId }),
    ConnectedPlatform.deleteMany({ user: userId }),
    PlatformIdentity.deleteMany({ user: userId }),
    SupportRequest.deleteMany({ user: userId }),
  ]);

  await User.deleteOne({ _id: userId });
};