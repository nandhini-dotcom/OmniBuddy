import api from "./api.js";

// AI answers can take a while, so these two requests get a longer time limit.
const AI_TIMEOUT_MS = 90000;

export const listConversations = async ({ page = 1, limit = 10, search = "" } = {}) => {
  const params = { page, limit };
  if (search) params.search = search;
  const { data } = await api.get("/conversations", { params });
  return data;
};

export const createConversation = async (title) => {
  const { data } = await api.post("/conversations", title ? { title } : {});
  return data;
};

export const getConversation = async (id) => {
  const { data } = await api.get(`/conversations/${id}`);
  return data;
};

export const renameConversation = async (id, title) => {
  const { data } = await api.patch(`/conversations/${id}`, { title });
  return data;
};

export const deleteConversation = async (id) => {
  const { data } = await api.delete(`/conversations/${id}`);
  return data;
};

export const listMessages = async (id, { before, limit = 30 } = {}) => {
  const params = { limit };
  if (before) params.before = before;
  const { data } = await api.get(`/conversations/${id}/messages`, { params });
  return data;
};

// Returns { userMessage, assistantMessage, aiError, conversation }
export const addMessage = async (id, content) => {
  const { data } = await api.post(
    `/conversations/${id}/messages`,
    { content },
    { timeout: AI_TIMEOUT_MS }
  );
  return data;
};

// Returns { assistantMessage, aiError, conversation }
export const regenerateReply = async (id) => {
  const { data } = await api.post(`/conversations/${id}/regenerate`, {}, { timeout: AI_TIMEOUT_MS });
  return data;
};