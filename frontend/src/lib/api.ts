import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

export const api = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  config.headers["X-Correlation-ID"] = crypto.randomUUID();
  const token = localStorage.getItem("jmd_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    if (status === 401 && !window.location.pathname.startsWith("/login")) {
      localStorage.removeItem("jmd_token");
      localStorage.removeItem("jmd_user");
      window.location.replace("/login");
    }
    return Promise.reject(err);
  }
);

export function getApiError(err: any, fallback = "Something went wrong"): string {
  return err?.response?.data?.message || err?.message || fallback;
}
