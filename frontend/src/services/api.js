import axios from "axios";
import { today } from "../lib/date";
import tokens from "./tokens";

/** Fired when the session can no longer be renewed. AuthContext listens. */
export const SIGNED_OUT = "cx:signed-out";
/** Fired with `detail: true` while the first response is taking long. */
export const SERVER_WAKING = "cx:server-waking";

const WAKING_AFTER_MS = 4_000;

/** Accept "https://host", "https://host/" and "https://host/api/v1". */
function resolveBaseURL(url) {
  if (!url) return "/api/v1"; // development: proxied by Vite
  const trimmed = url.trim().replace(/\/+$/, "");
  return trimmed.endsWith("/api/v1") ? trimmed : `${trimmed}/api/v1`;
}

const configured = Boolean(import.meta.env.VITE_API_URL) || import.meta.env.DEV;

const api = axios.create({
  baseURL: resolveBaseURL(import.meta.env.VITE_API_URL),
  timeout: 120_000, // a sleeping free-tier server needs about a minute to start
});

// ── Slow first response (the free server sleeps when idle) ──────────
let answered = false;
let wakingTimer = null;

const setWaking = (waking) =>
  window.dispatchEvent(new CustomEvent(SERVER_WAKING, { detail: waking }));

function watchFirstResponse() {
  if (!answered && !wakingTimer) wakingTimer = setTimeout(setWaking, WAKING_AFTER_MS, true);
}

function firstResponseDone(ok) {
  answered ||= ok;
  clearTimeout(wakingTimer);
  wakingTimer = null;
  setWaking(false);
}

// ── Requests: token and the user's calendar day ─────────────────────
api.interceptors.request.use((config) => {
  if (!configured) {
    const error = new Error("VITE_API_URL is not set");
    error.userMessage = "This site isn't connected to its server yet (VITE_API_URL is not set).";
    throw error;
  }
  if (tokens.access) config.headers.Authorization = `Bearer ${tokens.access}`;
  config.headers["X-Client-Date"] = today();
  watchFirstResponse();
  return config;
});

// ── Responses: renew an expired token once, then retry ──────────────
let refreshing = null;

function refreshSession() {
  // Requests that fail together share one refresh.
  const token = tokens.refresh;
  refreshing ??= api
    .post("/auth/refresh", { refresh_token: token })
    .then(({ data }) => {
      // Not if the user signed out (or in as someone else) meanwhile.
      if (tokens.refresh === token) tokens.save(data);
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

function signOut() {
  tokens.clear();
  window.dispatchEvent(new Event(SIGNED_OUT));
}

api.interceptors.response.use(
  (response) => {
    firstResponseDone(true);
    return response;
  },
  async (error) => {
    if (axios.isCancel(error)) throw error;
    const { config, response } = error;
    firstResponseDone(Boolean(response));

    // On /auth/login a 401 means a wrong password, not an expired session.
    const isAuthCall = /^\/auth\/(login|register|refresh)$/.test(config?.url ?? "");
    if (response?.status !== 401 || isAuthCall) throw error;

    if (config.retried || !tokens.refresh) {
      signOut();
      throw error;
    }
    try {
      await refreshSession();
    } catch (refreshError) {
      // Only a rejected token ends the session; a network problem does not.
      if (refreshError.response?.status === 401) signOut();
      throw refreshError;
    }
    return api({ ...config, retried: true });
  },
);

export default api;
