// API layer — all data lives in MongoDB behind the Express API.
//
// BASE_URL is empty by default: in dev the Vite proxy forwards /api to the
// local server (vite.config.js), and in production nginx does the same, so
// requests are same-origin either way. Set VITE_API_URL to point elsewhere.

const BASE_URL = import.meta.env.VITE_API_URL || "";

// ── Auth plumbing — registered by AuthProvider ───────────────────────────────

let authConfig = { getToken: null, sub: null };
export const setAuth = (cfg) => {
  authConfig = { ...authConfig, ...cfg };
};

const request = async (path, { method = "GET", body, allow404 = false } = {}) => {
  const headers = { "Content-Type": "application/json" };
  if (authConfig.getToken) {
    const token = await authConfig.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  } else if (authConfig.sub) {
    // Demo mode — the server accepts this header only when Auth0 is not
    // configured on its side either.
    headers["x-demo-sub"] = authConfig.sub;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 404 && allow404) return null;
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Erro na requisição (${res.status})`);
  }
  return res.json();
};

// ── Profile ──────────────────────────────────────────────────────────────────

export const fetchMe = () => request("/api/users/me", { allow404: true });

export const saveProfile = (data) =>
  request("/api/users/me", { method: "PUT", body: data });

export const addPhoto = (photo) =>
  request("/api/users/me/photos", { method: "POST", body: { photo } });

export const removePhoto = (index) =>
  request(`/api/users/me/photos/${index}`, { method: "DELETE" });

// ── Daily reading ────────────────────────────────────────────────────────────

export const fetchDaily = () => request("/api/daily");

export const likeHoroscope = (liked) =>
  request("/api/daily/like", { method: "POST", body: { liked } });

// ── Match profiles ───────────────────────────────────────────────────────────

export const fetchMatchProfile = (id) =>
  request(`/api/users/${id}`, { allow404: true });

export const reportUser = (id, reason, details) =>
  request(`/api/users/${id}/report`, { method: "POST", body: { reason, details } });

// ── Messages ─────────────────────────────────────────────────────────────────

export const fetchConversations = () => request("/api/messages");

export const fetchThread = (otherId) =>
  request(`/api/messages/${otherId}`, { allow404: true });

export const sendMessage = (otherId, text, isOpener = false) =>
  request(`/api/messages/${otherId}`, {
    method: "POST",
    body: { text, isOpener },
  });
