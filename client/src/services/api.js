import axios from "axios";

// One shared Axios instance. Every API call in the app uses this.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  timeout: 15000,
  withCredentials: true, // sends the secure login cookie
  headers: {
    "Content-Type": "application/json",
  },
});

// If any non-login request says "not logged in", tell the app to clear the user.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    if (status === 401 && !url.startsWith("/auth/")) {
      window.dispatchEvent(new Event("auth:unauthorized"));
    }
    return Promise.reject(error);
  }
);

export default api;