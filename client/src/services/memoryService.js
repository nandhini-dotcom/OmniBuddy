import api from "./api.js";

export const listMemories = async () => {
  const { data } = await api.get("/memories");
  return data;
};

export const createMemory = async (payload) => {
  const { data } = await api.post("/memories", payload);
  return data;
};

export const deleteMemory = async (id) => {
  const { data } = await api.delete(`/memories/${id}`);
  return data;
};

export const deleteAllMemories = async () => {
  const { data } = await api.delete("/memories");
  return data;
};