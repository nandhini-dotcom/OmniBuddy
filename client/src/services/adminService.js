import api from "./api.js";

const get = async (url, params) => (await api.get(url, { params })).data;

export const getOverview = () => get("/admin/overview");
export const getUsage = () => get("/admin/usage");
export const getPlatformStatus = () => get("/admin/platforms");
export const getSystemHealth = () => get("/admin/health");
export const getAdminLogs = (params) => get("/admin/logs", params);

export const getAiConfig = () => get("/admin/ai");
export const testAiProvider = async (providerId) =>
  (await api.post("/admin/ai/test", { providerId }, { timeout: 90000 })).data;

export const getFeatures = () => get("/admin/features");
export const updateFeatures = async (changes) => (await api.patch("/admin/features", changes)).data;

export const listUsers = (params) => get("/admin/users", params);
export const getUserDetails = (id) => get(`/admin/users/${id}`);
export const setUserActive = async (id, isActive) =>
  (await api.patch(`/admin/users/${id}/status`, { isActive })).data;
export const forceUserLogout = async (id) => (await api.post(`/admin/users/${id}/logout`)).data;
export const deleteUserAccount = async (id, password) =>
  (await api.delete(`/admin/users/${id}`, { data: { password } })).data;

export const listReports = (params) => get("/admin/reports", params);
export const updateReport = async (id, payload) =>
  (await api.patch(`/admin/reports/${id}`, payload)).data;