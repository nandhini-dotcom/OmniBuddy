import api from "./api.js";

export const listMyRequests = async () => {
  const { data } = await api.get("/support");
  return data;
};

export const createSupportRequest = async (payload) => {
  const { data } = await api.post("/support", payload);
  return data;
};