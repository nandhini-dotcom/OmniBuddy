import api from "./api.js";

// Returns { translation, simulated }
export const translateText = async (payload) => {
  const { data } = await api.post("/translate", payload, { timeout: 90000 });
  return data;
};