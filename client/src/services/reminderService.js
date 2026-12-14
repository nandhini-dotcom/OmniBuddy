import api from "./api.js";

export const listReminders = async ({ status = "pending", page = 1, limit = 10 } = {}) => {
  const { data } = await api.get("/reminders", { params: { status, page, limit } });
  return data;
};

export const createReminder = async (payload) => {
  const { data } = await api.post("/reminders", payload);
  return data;
};

export const updateReminder = async (id, payload) => {
  const { data } = await api.patch(`/reminders/${id}`, payload);
  return data;
};

export const deleteReminder = async (id) => {
  const { data } = await api.delete(`/reminders/${id}`);
  return data;
};

export const listDueReminders = async () => {
  const { data } = await api.get("/reminders/due");
  return data;
};

export const acknowledgeReminders = async (ids) => {
  const { data } = await api.post("/reminders/ack", { ids });
  return data;
};