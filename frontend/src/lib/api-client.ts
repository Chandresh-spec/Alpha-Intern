const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "/api/v1";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  retryAfter?: number;

  constructor(message: string, status: number, code = "API_ERROR", details?: unknown, retryAfter?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryAfter = retryAfter;
  }
}

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=").slice(1).join("=")) : null;
}

let csrfPromise: Promise<string | null> | null = null;

async function ensureCsrfToken(): Promise<string | null> {
  const existing = getCookie("csrftoken");
  if (existing) return existing;
  if (!csrfPromise) {
    csrfPromise = fetch(`${API_BASE}/auth/csrf/`, {
      method: "GET",
      credentials: "include",
    })
      .then(async (res) => {
        if (!res.ok) return getCookie("csrftoken");
        const data = await res.json().catch(() => null);
        return getCookie("csrftoken") || data?.csrfToken || null;
      })
      .finally(() => {
        csrfPromise = null;
      });
  }
  return csrfPromise;
}

// Single-flight refresh lock so parallel 401s only trigger one refresh request
let refreshInFlight: Promise<boolean> | null = null;

async function refreshSessionSingleFlight(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const csrfToken = await ensureCsrfToken();
        const headers: Record<string, string> = {};
        if (csrfToken) headers["X-CSRFToken"] = csrfToken;

        const res = await fetch(`${API_BASE}/auth/refresh/`, {
          method: "POST",
          credentials: "include",
          headers,
        });
        return res.ok;
      } catch {
        return false;
      } finally {
        refreshInFlight = null;
      }
    })();
  }
  return refreshInFlight;
}

export interface RequestOptions extends RequestInit {
  skipAuthRefresh?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { skipAuthRefresh = false, headers: customHeaders, ...rest } = options;
  const method = (rest.method || "GET").toUpperCase();
  const isUnsafe = !["GET", "HEAD", "OPTIONS", "TRACE"].includes(method);

  const headers: Record<string, string> = {
    ...(rest.body ? { "Content-Type": "application/json" } : {}),
    ...(customHeaders as Record<string, string>),
  };

  if (isUnsafe) {
    const csrfToken = await ensureCsrfToken();
    if (csrfToken) {
      headers["X-CSRFToken"] = csrfToken;
    }
  }

  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  let response = await fetch(url, {
    ...rest,
    method,
    headers,
    credentials: "include",
  });

  if (
    response.status === 401 &&
    !skipAuthRefresh &&
    !path.startsWith("/auth/login") &&
    !path.startsWith("/auth/refresh") &&
    !path.startsWith("/auth/register") &&
    !path.startsWith("/auth/verify-email") &&
    !path.startsWith("/auth/resend-otp") &&
    !path.startsWith("/auth/forgot-password") &&
    !path.startsWith("/auth/reset-password")
  ) {
    const refreshed = await refreshSessionSingleFlight();
    if (refreshed) {
      if (isUnsafe) {
        const latestCsrf = getCookie("csrftoken");
        if (latestCsrf) headers["X-CSRFToken"] = latestCsrf;
      }
      response = await fetch(url, {
        ...rest,
        method,
        headers,
        credentials: "include",
      });
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const errObj = payload?.error;
    let message = errObj?.message || payload?.detail || `Request failed (${response.status})`;
    if (errObj?.details && typeof errObj.details === "object" && !Array.isArray(errObj.details)) {
      const parts = Object.entries(errObj.details as Record<string, unknown>).map(([k, v]) => {
        const val = Array.isArray(v) ? v.join(", ") : String(v);
        return `${k}: ${val}`;
      });
      if (parts.length > 0) {
        message = parts.join(" | ");
      }
    }
    const code = errObj?.code || "API_ERROR";
    const retryAfter = errObj?.retry_after;
    throw new ApiError(message, response.status, code, errObj?.details, retryAfter);
  }

  return payload as T;
}
