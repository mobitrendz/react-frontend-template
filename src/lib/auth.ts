import { client } from "../client/client.gen";
import { getApiBaseUrl } from "../config";

const TOKEN_KEY = "auth_token";
const REFRESH_TOKEN_KEY = "refresh_token";
const REFRESH_PATH = "/api/v1/login/refresh-token";

// Requests that must never trigger a refresh-and-retry: a 401 from these
// means bad credentials or a dead refresh token, not an expired access token.
const NO_REFRESH_PATHS = ["/api/v1/login/access-token", REFRESH_PATH];

const setAuthHeader = (token: string | undefined) => {
  client.setConfig({
    headers: {
      Authorization: token ? `Bearer ${token}` : undefined,
    },
  });
};

// One refresh at a time: when several requests get a 401 together, they all
// wait for the same refresh instead of each spending the refresh token.
let refreshInFlight: Promise<string | null> | null = null;

/**
 * Exchange the stored refresh token for a new token pair.
 * Resolves to the new access token, or null when the session cannot be
 * renewed (no refresh token, revoked, expired or network failure).
 *
 * Uses the platform fetch directly so it never re-enters `authFetch`.
 */
const refreshAccessToken = (): Promise<string | null> => {
  if (refreshInFlight) return refreshInFlight;

  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
  if (!refreshToken) return Promise.resolve(null);

  refreshInFlight = (async () => {
    try {
      const response = await globalThis.fetch(
        `${getApiBaseUrl()}${REFRESH_PATH}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: refreshToken }),
        },
      );
      if (!response.ok) {
        localStorage.removeItem(REFRESH_TOKEN_KEY);
        return null;
      }
      const data = (await response.json()) as {
        access_token: string;
        refresh_token?: string | null;
      };
      auth.setToken(data.access_token);
      if (data.refresh_token) auth.setRefreshToken(data.refresh_token);
      return data.access_token;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
};

/**
 * Fetch used by the generated API client. On a 401 for an authenticated
 * request it refreshes the access token once and retries the request.
 * If the refresh fails, the original 401 is returned so the AuthContext
 * interceptor can sign the user out.
 */
export const authFetch = async (
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> => {
  const request = new Request(input, init);
  const path = new URL(request.url).pathname;
  const canRetry =
    request.headers.has("Authorization") &&
    !NO_REFRESH_PATHS.some((p) => path.endsWith(p));

  // fetch() consumes the body, so keep a copy for a possible retry.
  const backup = canRetry ? request.clone() : null;
  const response = await globalThis.fetch(request);

  if (response.status !== 401 || !backup) return response;

  const newToken = await refreshAccessToken();
  if (!newToken) return response;

  const headers = new Headers(backup.headers);
  headers.set("Authorization", `Bearer ${newToken}`);
  return globalThis.fetch(new Request(backup, { headers }));
};

export const auth = {
  setToken: (token: string) => {
    localStorage.setItem(TOKEN_KEY, token);
    setAuthHeader(token);
  },
  getToken: () => {
    return localStorage.getItem(TOKEN_KEY);
  },
  setRefreshToken: (token: string) => {
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
  },
  getRefreshToken: () => {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  },
  clearToken: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    setAuthHeader(undefined);
  },
  isAuthenticated: () => {
    return !!localStorage.getItem(TOKEN_KEY);
  },
  initialize: () => {
    // Set dynamic base URL based on current host, and route every SDK call
    // through authFetch so expired access tokens are renewed transparently.
    client.setConfig({
      baseUrl: getApiBaseUrl(),
      fetch: authFetch,
    });

    const token = localStorage.getItem(TOKEN_KEY);
    if (token) setAuthHeader(token);
  },
};
