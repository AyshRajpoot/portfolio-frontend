// ─── Admin API helper — bearer token + cookie session ───
//
// The backend issues a random, revocable token on login. It is stored in an
// httpOnly cookie (primary, XSS-resistant) and also returned to the client so
// this helper can send `Authorization: Bearer <token>`. Both are accepted by
// every /api/admin/* endpoint.

export const ADMIN_TOKEN_KEY = "pf_admin_token";
export const ADMIN_UNAUTHORIZED_EVENT = "pf-admin-unauthorized";
export const ADMIN_OPERATION_START_EVENT = "pf-admin-operation-start";
export const ADMIN_OPERATION_END_EVENT = "pf-admin-operation-end";

let installed = false;

export function getAdminToken(): string {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setAdminToken(token: string | null | undefined): void {
  try {
    if (token) sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    else sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    /* storage unavailable (private mode) — cookie session still works */
  }
}

export function clearAdminToken(): void {
  setAdminToken(null);
}

/**
 * Attach the admin bearer token to every `/api/admin/*` request made by the
 * admin bundle and drop the session on 401. Installed once when the admin
 * section loads, so public portfolio requests are never touched.
 */
export function installAdminFetch(): void {
  if (installed || typeof window === "undefined") return;
  installed = true;

  const original = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.pathname
          : input.url;

    const isAdminCall = /\/api\/admin(\/|\?|$)/.test(url);
    const isAuthCall = /\/api\/admin\/(login|session|logout)(\/|\?|$)/.test(url);
    if (!isAdminCall || isAuthCall) return original(input, init);

    const headers = new Headers(
      init?.headers || (input instanceof Request ? input.headers : undefined)
    );
    const token = getAdminToken();
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    const method = (init?.method || "GET").toUpperCase();
    const isMutation = method !== "GET" && method !== "HEAD";
    const isReorder = /\/api\/admin\/reorder(\/|\?|$)/.test(url);
    const operation = /\/media(\/|\?|$)/.test(url)
      ? "Uploading to Cloudinary..."
      : "Processing...";
    // Reordering is an immediate drag/arrow interaction. Do not cover the
    // admin panel with the global processing overlay while it saves.
    if (isMutation && !isReorder) {
      window.dispatchEvent(new CustomEvent(ADMIN_OPERATION_START_EVENT, { detail: { operation } }));
    }
    try {
      const res = await original(input, {
        ...init,
        headers,
        credentials: "include",
      });

      if (res.status === 401) {
        clearAdminToken();
        try {
          window.dispatchEvent(new Event(ADMIN_UNAUTHORIZED_EVENT));
        } catch {
          /* ignore */
        }
      }

      return res;
    } finally {
      if (isMutation && !isReorder) window.dispatchEvent(new Event(ADMIN_OPERATION_END_EVENT));
    }
  };
}

/** Fetch an admin endpoint with the bearer token and cookie attached. */
export async function adminFetch(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(init.headers || {});
  const token = getAdminToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(input, {
    ...init,
    headers,
    credentials: "include",
  });

  if (res.status === 401) {
    clearAdminToken();
    try {
      window.dispatchEvent(new Event(ADMIN_UNAUTHORIZED_EVENT));
    } catch {
      /* ignore */
    }
  }

  return res;
}
