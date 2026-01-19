import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

export const http = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

const ACCESS_TOKEN_KEY = "access_token";

export const getAccessToken = () => localStorage.getItem(ACCESS_TOKEN_KEY);
export const setAccessToken = (token) => {
  if (token) localStorage.setItem(ACCESS_TOKEN_KEY, token);
  else localStorage.removeItem(ACCESS_TOKEN_KEY);
};

// ===== cookie helper =====
export function getCookie(name) {
  const v = `; ${document.cookie}`;
  const parts = v.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(";").shift();
  return null;
}

export function setRefreshCookie(refreshToken) {
  if (!refreshToken) return;
  document.cookie = `refresh_token=${refreshToken}; Path=/; Max-Age=${60 * 60 * 24 * 7}; SameSite=Lax`;
}

export function clearRefreshCookie() {
  document.cookie = "refresh_token=; Path=/; Max-Age=0; SameSite=Lax";
  document.cookie =
    "refresh_token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
}

// ===== refresh handling =====
let refreshPromise = null;

// OPTIONAL (bagus): axios khusus untuk refresh biar ga kena interceptor
const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshToken = getCookie("refresh_token");

      // ✅ kalau belum login, jangan call refresh endpoint
      if (!refreshToken) throw new Error("NO_REFRESH_TOKEN");

      // ✅ kalau backend kamu hanya bisa baca form-urlencoded, pakai ini:
      const body = new URLSearchParams();
      body.append("refresh_token", refreshToken);

      const res = await refreshClient.post("/auth/refresh-token", body, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });

      const newAccessToken = res.data?.data?.access_token || res.data?.access_token;
      if (!newAccessToken) throw new Error("NO_ACCESS_TOKEN_FROM_REFRESH");

      setAccessToken(newAccessToken);
      return newAccessToken;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

// ===== attach access token =====
http.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ===== auto refresh on 401 =====
http.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;
    const url = originalRequest?.url || "";

    // ✅ jangan auto-refresh untuk endpoint auth
    const isAuthEndpoint =
      url.includes("/auth/login") ||
      url.includes("/auth/refresh-token") ||
      url.includes("/auth/register") ||
      url.includes("/auth/forgot-password") ||
      url.includes("/auth/change-password");

    if (isAuthEndpoint) throw error;

    // cuma handle 401
    if (error?.response?.status !== 401) throw error;

    // cegah infinite retry
    if (originalRequest?._retry) throw error;
    originalRequest._retry = true;

    try {
      const newToken = await refreshAccessToken();
      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return http(originalRequest);
    } catch (e) {
      // ✅ kalau belum login, jangan dianggap error aneh — cukup bersihin & lempar
      setAccessToken(null);
      clearRefreshCookie();
      throw error;
    }
  }
);
