import api from "./api.js";

// Returns { mode, providers: [{ id, label }], current }
export const getAiProviders = async () => {
  const { data } = await api.get("/ai/providers");
  return data;
};