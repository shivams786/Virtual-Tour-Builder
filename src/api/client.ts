export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api").replace(/\/$/, "");

export type ApiErrorBody = Record<string, unknown> | string;

export class ApiError extends Error {
  status: number;
  body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody) {
    const detail =
      typeof body === "string"
        ? body
        : typeof body?.detail === "string"
          ? body.detail
          : "The server could not complete that request.";
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export const tokenStore = {
  getAccess: () => localStorage.getItem("vtb_access"),
  getRefresh: () => localStorage.getItem("vtb_refresh"),
  set(access: string, refresh?: string) {
    localStorage.setItem("vtb_access", access);
    if (refresh) {
      localStorage.setItem("vtb_refresh", refresh);
    }
  },
  clear() {
    localStorage.removeItem("vtb_access");
    localStorage.removeItem("vtb_refresh");
    localStorage.removeItem("vtb_user");
  },
};

const parseBody = async (response: Response) => {
  const contentType = response.headers.get("content-type") || "";
  if (response.status === 204) {
    return null;
  }
  if (contentType.includes("application/json")) {
    return response.json();
  }
  return response.text();
};

let refreshPromise: Promise<boolean> | null = null;

const refreshAccessToken = async (): Promise<boolean> => {
  const refresh = tokenStore.getRefresh();
  if (!refresh) {
    return false;
  }

  const response = await fetch(`${API_BASE_URL}/auth/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  });

  if (!response.ok) {
    tokenStore.clear();
    window.dispatchEvent(new Event("vtb-auth-lost"));
    return false;
  }

  const data = await response.json();
  tokenStore.set(data.access, data.refresh);
  return true;
};

interface ApiRequestOptions extends RequestInit {
  auth?: boolean;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { auth = false, headers, body, ...rest } = options;
  const requestHeaders = new Headers(headers);

  if (!(body instanceof FormData) && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  const access = tokenStore.getAccess();
  if (auth && access) {
    requestHeaders.set("Authorization", `Bearer ${access}`);
  }

  const run = () =>
    fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      body,
      headers: requestHeaders,
    });

  let response = await run();

  if (response.status === 401 && auth) {
    refreshPromise = refreshPromise || refreshAccessToken().finally(() => (refreshPromise = null));
    const refreshed = await refreshPromise;
    if (refreshed) {
      const newAccess = tokenStore.getAccess();
      if (newAccess) {
        requestHeaders.set("Authorization", `Bearer ${newAccess}`);
      }
      response = await run();
    }
  }

  const parsed = await parseBody(response);
  if (!response.ok) {
    throw new ApiError(response.status, parsed || response.statusText);
  }
  return parsed as T;
}

export function queryString(params: Record<string, string | number | boolean | undefined | null>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  });
  const value = search.toString();
  return value ? `?${value}` : "";
}
