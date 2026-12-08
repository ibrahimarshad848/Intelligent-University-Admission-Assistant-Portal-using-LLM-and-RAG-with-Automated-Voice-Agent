// Talks to the FastAPI backend and keeps the logged-in session in the browser.

export type Role = "student" | "admin";

export type Session = {
  token: string;
  role: Role;
  name: string | null;
  email: string;
  refresh?: string;
};

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") || "http://localhost:8000";
const KEY = "indus_session";

/** keep = true: stays after closing the browser. keep = false: only this tab. */
export function saveSession(session: Session, keep: boolean) {
  clearSession();
  (keep ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(session));
}

export function getSession(): Session | null {
  const raw = sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY);
  if (!raw) return null;
  try { return JSON.parse(raw) as Session; } catch { return null; }
}

function storeOf(): Storage | null {
  if (sessionStorage.getItem(KEY)) return sessionStorage;
  if (localStorage.getItem(KEY)) return localStorage;
  return null;
}

let refreshing: Promise<boolean> | null = null;

/** Login tokens last one hour; this quietly gets a new one so people are not thrown out mid-work. */
async function refreshToken(): Promise<boolean> {
  const session = getSession();
  const store = storeOf();
  if (!session?.refresh || !store) return false;
  refreshing ??= (async () => {
    try {
      const res = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: session.refresh }),
      });
      if (!res.ok) return false;
      const data = await res.json();
      store.setItem(KEY, JSON.stringify({ ...session, token: data.access_token, refresh: data.refresh_token }));
      return true;
    } catch {
      return false;
    } finally {
      setTimeout(() => { refreshing = null; }, 0);
    }
  })();
  return refreshing;
}

export function clearSession() {
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
}

type Options = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  json?: unknown;
  body?: FormData;
};

/** Calls the backend and returns the JSON answer. Throws an Error with a readable message on failure. */
export async function api<T = unknown>(path: string, opts: Options = {}, retried = false): Promise<T> {
  const headers: Record<string, string> = {};
  const session = getSession();
  if (session?.token) headers.Authorization = `Bearer ${session.token}`;
  let body: BodyInit | undefined = opts.body;
  if (opts.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.json);
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { method: opts.method ?? "GET", headers, body });
  } catch {
    throw new Error("Cannot reach the server. Please check your internet and try again.");
  }

  const text = await res.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }

  if (!res.ok) {
    if (res.status === 401 && session && !retried && path !== "/auth/refresh" && await refreshToken()) {
      return api<T>(path, opts, true);
    }
    if (res.status === 401 && session) {
      clearSession();
      if (!location.pathname.startsWith("/admin/magic") && location.pathname !== "/") location.assign("/");
    }
    const detail = (data as { detail?: unknown } | null)?.detail;
    let msg = `Request failed (${res.status})`;
    if (res.status === 429 && typeof detail !== "string") msg = "Too many requests. Please wait a little and try again.";
    if (res.status >= 500 && typeof detail !== "string") msg = "The server had a problem. Please try again in a moment.";
    if (typeof detail === "string") msg = detail;
    else if (detail && typeof detail === "object" && !Array.isArray(detail)) {
      const d = detail as { message?: string; reasons?: string[] };
      msg = [d.message, ...(d.reasons ?? [])].filter(Boolean).join(" ") || msg;
    }
    else if (Array.isArray(detail) && detail.length) {
      msg = detail.map((d: { msg?: string }) => d?.msg ?? "").filter(Boolean).join(", ") || msg;
    }
    throw new Error(msg);
  }
  return data as T;
}
