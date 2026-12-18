import api from "./api.js";

export const listPlatforms = async () => {
  const { data } = await api.get("/platforms");
  return data;
};

// Returns { code, displayCode, expiresAt, botUsername, deepLink }
export const startTelegramLink = async () => {
  const { data } = await api.post("/platforms/telegram/link");
  return data;
};

export const disconnectTelegram = async () => {
  const { data } = await api.delete("/platforms/telegram");
  return data;
};