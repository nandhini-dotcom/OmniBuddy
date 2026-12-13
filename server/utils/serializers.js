// The only shapes of data sent to the browser. Internal fields never leave the server.

export const serializeConversation = (conversation) => ({
  id: conversation._id.toString(),
  title: conversation.title,
  platform: conversation.platform,
  messageCount: conversation.messageCount,
  lastMessageAt: conversation.lastMessageAt,
  createdAt: conversation.createdAt,
  updatedAt: conversation.updatedAt,
});

export const serializeMessage = (message) => ({
  id: message._id.toString(),
  conversationId: message.conversation.toString(),
  role: message.role,
  content: message.content,
  platform: message.platform,
  isSimulated: message.aiModel === "mock",
  createdAt: message.createdAt,
});