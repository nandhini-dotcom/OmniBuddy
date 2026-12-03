import api from "./api.js";

export const updateProfile = async (payload) => {
  const { data } = await api.patch("/users/me", payload);
  return data;
};

export const changePassword = async (payload) => {
  const { data } = await api.post("/users/me/password", payload);
  return data;
};

export const deleteAccount = async (password) => {
  const { data } = await api.delete("/users/me", { data: { password } });
  return data;
};