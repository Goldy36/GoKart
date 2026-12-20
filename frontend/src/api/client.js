import axios from "axios";

const client = axios.create({
  withCredentials: true,
  headers: { "X-GoKart": "1" },
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api"
});

client.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && !/^\/(auth|portal)\//.test(error.config?.url || "")) {
    window.dispatchEvent(new Event("session-expired"));
  }
  return Promise.reject(error);
});

export const portalFetch = (path, options) => fetch(client.defaults.baseURL + path, {
  ...options,
  credentials: "include",
  headers: { ...options.headers, "X-GoKart": "1" }
});

export default client;

