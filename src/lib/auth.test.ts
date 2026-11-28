import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { auth, authFetch } from "./auth";
import { client } from "../client/client.gen";

vi.mock("../config", () => ({
  getApiBaseUrl: () => "http://api.test",
}));

// Mock the client
vi.mock("../client/client.gen", () => ({
  client: {
    setConfig: vi.fn(),
  },
}));

describe("Auth Utility", () => {
  beforeEach(() => {
    // Mock localStorage
    const storage: Record<string, string> = {};
    (globalThis as any).localStorage = {
      getItem: vi.fn((key) => storage[key] || null),
      setItem: vi.fn((key, value) => {
        storage[key] = value;
      }),
      removeItem: vi.fn((key) => {
        delete storage[key];
      }),
      clear: vi.fn(() => {
        for (const key in storage) delete storage[key];
      }),
      length: 0,
      key: vi.fn(),
    } as any;
    vi.clearAllMocks();
  });

  it("sets the token correctly", () => {
    const token = "test-token";
    auth.setToken(token);

    expect(localStorage.getItem("auth_token")).toBe(token);
    expect(client.setConfig).toHaveBeenCalledWith({
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  });

  it("clears the token correctly", () => {
    localStorage.setItem("auth_token", "old-token");
    localStorage.setItem("refresh_token", "old-refresh");
    auth.clearToken();

    expect(localStorage.getItem("auth_token")).toBeNull();
    expect(localStorage.getItem("refresh_token")).toBeNull();
    expect(client.setConfig).toHaveBeenCalledWith({
      headers: {
        Authorization: undefined,
      },
    });
  });

  it("checks authentication status", () => {
    expect(auth.isAuthenticated()).toBe(false);
    localStorage.setItem("auth_token", "valid-token");
    expect(auth.isAuthenticated()).toBe(true);
  });

  it("stores the refresh token", () => {
    auth.setRefreshToken("r1");
    expect(auth.getRefreshToken()).toBe("r1");
  });

  it("routes client requests through authFetch", () => {
    auth.initialize();
    expect(client.setConfig).toHaveBeenCalledWith({
      baseUrl: "http://api.test",
      fetch: authFetch,
    });
  });

  it("initializes from localStorage", () => {
    const token = "saved-token";
    localStorage.setItem("auth_token", token);
    auth.initialize();

    expect(client.setConfig).toHaveBeenCalledWith({
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  });

  describe("authFetch", () => {
    const authed = (url = "http://api.test/api/v1/todos/", init = {}) =>
      new Request(url, {
        headers: { Authorization: "Bearer old" },
        ...init,
      });
    const json = (status: number, body: unknown = {}) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
      });

    let fetchMock: ReturnType<typeof vi.fn>;
    beforeEach(() => {
      fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
    });
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it("passes successful responses through without refreshing", async () => {
      fetchMock.mockResolvedValueOnce(json(200, { ok: true }));
      const response = await authFetch(authed());
      expect(response.status).toBe(200);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("refreshes on 401 and retries with the new token and same body", async () => {
      localStorage.setItem("refresh_token", "r1");
      fetchMock
        .mockResolvedValueOnce(json(401))
        .mockResolvedValueOnce(
          json(200, { access_token: "new", refresh_token: "r2" }),
        )
        .mockResolvedValueOnce(json(201, { id: "t1" }));

      const response = await authFetch(
        authed("http://api.test/api/v1/todos/", {
          method: "POST",
          body: JSON.stringify({ title: "x" }),
        }),
      );

      expect(response.status).toBe(201);
      const [refreshUrl, refreshInit] = fetchMock.mock.calls[1];
      expect(refreshUrl).toBe("http://api.test/api/v1/login/refresh-token");
      expect(JSON.parse(refreshInit.body)).toEqual({ refresh_token: "r1" });

      const retried: Request = fetchMock.mock.calls[2][0];
      expect(retried.headers.get("Authorization")).toBe("Bearer new");
      expect(await retried.text()).toBe(JSON.stringify({ title: "x" }));
      expect(localStorage.getItem("auth_token")).toBe("new");
      expect(localStorage.getItem("refresh_token")).toBe("r2");
    });

    it("shares one refresh between concurrent 401s", async () => {
      localStorage.setItem("refresh_token", "r1");
      fetchMock.mockImplementation(async (input: any) => {
        const url = typeof input === "string" ? input : input.url;
        if (url.endsWith("/login/refresh-token")) {
          return json(200, { access_token: "new", refresh_token: "r2" });
        }
        return input.headers.get("Authorization") === "Bearer new"
          ? json(200)
          : json(401);
      });

      const [a, b] = await Promise.all([
        authFetch(authed()),
        authFetch(authed()),
      ]);

      expect(a.status).toBe(200);
      expect(b.status).toBe(200);
      const refreshCalls = fetchMock.mock.calls.filter(([input]) =>
        String(typeof input === "string" ? input : input.url).endsWith(
          "/login/refresh-token",
        ),
      );
      expect(refreshCalls).toHaveLength(1);
    });

    it("returns the original 401 when the refresh is rejected", async () => {
      localStorage.setItem("refresh_token", "revoked");
      fetchMock
        .mockResolvedValueOnce(json(401))
        .mockResolvedValueOnce(json(401));

      const response = await authFetch(authed());

      expect(response.status).toBe(401);
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(localStorage.getItem("refresh_token")).toBeNull();
    });

    it("returns the 401 when there is no refresh token", async () => {
      fetchMock.mockResolvedValueOnce(json(401));
      const response = await authFetch(authed());
      expect(response.status).toBe(401);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("returns the 401 when the refresh request fails on the network", async () => {
      localStorage.setItem("refresh_token", "r1");
      fetchMock
        .mockResolvedValueOnce(json(401))
        .mockRejectedValueOnce(new TypeError("Failed to fetch"));
      const response = await authFetch(authed());
      expect(response.status).toBe(401);
    });

    it("never refreshes for the login endpoint", async () => {
      localStorage.setItem("refresh_token", "r1");
      fetchMock.mockResolvedValueOnce(json(401));
      const response = await authFetch(
        authed("http://api.test/api/v1/login/access-token", { method: "POST" }),
      );
      expect(response.status).toBe(401);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("never refreshes requests sent without a token", async () => {
      localStorage.setItem("refresh_token", "r1");
      fetchMock.mockResolvedValueOnce(json(401));
      await authFetch(new Request("http://api.test/api/v1/todos/"));
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });
});
