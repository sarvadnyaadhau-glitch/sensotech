const apiBaseUrl = (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/+$/, "");

export type ApiAuthTokenGetter = () => Promise<string | null> | string | null;

let authTokenGetter: ApiAuthTokenGetter | null = null;

export function setApiAuthTokenGetter(getter: ApiAuthTokenGetter | null): void {
  authTokenGetter = getter;
}

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${apiBaseUrl}${normalizedPath}`;
}

export async function apiFetch(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(options.headers);

  // Cloudflare Pages and Render are different sites, so Render cannot receive
  // the Clerk session cookie for Clerk's frontend API. Forward the session JWT.
  if (!headers.has("authorization") && authTokenGetter) {
    const token = await authTokenGetter();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  return fetch(apiUrl(path), {
    ...options,
    headers,
    credentials: options.credentials ?? "include",
    cache: options.cache ?? "no-store",
  });
}
