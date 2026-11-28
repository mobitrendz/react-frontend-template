import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useRef,
  ReactNode,
} from "react";
import { jwtDecode } from "jwt-decode";
import { auth } from "../lib/auth";
import { UserPublic, UserRole } from "../client/types.gen";
import { client } from "../client/client.gen";
import {
  logoutApiV1LoginLogoutPost,
  readMeApiV1UsersMeGet,
} from "../client/sdk.gen";

// Role Hierarchy
export enum Role {
  SUPER = "SUPER",
  ADMIN = "ADMIN",
  USER = "USER",
}

/**
 * Why the session ended. Decides the login page banner and whether the
 * backend is told to revoke the session.
 * - expired: the token was rejected and could not be refreshed (default)
 * - password_changed: the password was changed, which already revoked every
 *   session on the backend
 * - signed_out: the user clicked "Sign out"; calls POST /login/logout, which
 *   revokes every access and refresh token of the user, on all devices
 */
export type LogoutReason = "expired" | "password_changed" | "signed_out";

interface AuthContextType {
  user: UserPublic | null;
  /**
   * The access token the session started with. Treat it as a "has a session"
   * flag: it is not updated when the token is refreshed in the background
   * (see lib/auth.ts), so components depending on it don't refetch every time.
   */
  token: string | null;
  role: Role | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  accessDenied: boolean;
  login: (token: string, refreshToken?: string | null) => void;
  logout: (reason?: LogoutReason) => Promise<void>;
  hasPermission: (requiredRole: Role) => boolean;
  setAccessDenied: (denied: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  // Set while logging out, so the 401 from a stale session during sign-out
  // doesn't trigger a second, "expired" logout.
  const isLoggingOut = useRef(false);

  const fetchProfile = async (currentToken: string) => {
    try {
      // Set token for the client immediately so the profile request is authorized
      auth.setToken(currentToken);

      const response = await readMeApiV1UsersMeGet();
      if (response.data) {
        const profile = response.data;
        setUser(profile);
        const mappedRole = (profile.role || "USER").toUpperCase() as Role;
        setRole(mappedRole);
        return true;
      }
      return false;
    } catch (error) {
      console.error("Failed to fetch user profile:", error);
      return false;
    }
  };

  const decodeAndSetUser = async (newToken: string) => {
    try {
      setToken(newToken);
      const success = await fetchProfile(newToken);

      if (!success) {
        // Fallback to JWT decoding if API fails
        const decoded: any = jwtDecode(newToken);
        const rawRole = (
          decoded.role ||
          decoded.user_role ||
          "USER"
        ).toUpperCase();
        setRole(rawRole as Role);

        setUser({
          id: decoded.sub || "",
          email: decoded.email || "",
          full_name: decoded.full_name || "",
          role: rawRole.toLowerCase() as UserRole,
          is_active: true,
        });
      }

      setAccessDenied(false);
    } catch (error) {
      console.error("Auth initialization error:", error);
      logout();
    }
  };

  const login = (newToken: string, refreshToken?: string | null) => {
    if (refreshToken) auth.setRefreshToken(refreshToken);
    decodeAndSetUser(newToken);
  };

  const logout = async (reason?: LogoutReason) => {
    if (isLoggingOut.current) return;
    isLoggingOut.current = true;

    if (reason === "signed_out" && auth.getToken()) {
      // Revoke the session on the backend before forgetting the tokens. A
      // failure (network, already expired) must not keep the user signed in.
      try {
        await logoutApiV1LoginLogoutPost();
      } catch (error) {
        console.error("Logout request failed:", error);
      }
    }

    setUser(null);
    setToken(null);
    setRole(null);
    setAccessDenied(false);
    auth.clearToken();

    // Force immediate navigation to login if token expired or user logging out
    // Using window.location.replace for a definitive redirect
    if (window.location.pathname !== "/login") {
      // Callers such as onClick handlers may pass an event, so only trust
      // known reasons.
      const target =
        reason === "signed_out"
          ? "/login"
          : reason === "password_changed"
            ? "/login?password_changed=true"
            : "/login?expired=true";
      window.location.replace(target);
    }
    isLoggingOut.current = false;
  };

  const hasPermission = (requiredRole: Role): boolean => {
    if (!role) return false;
    const hierarchy = {
      [Role.SUPER]: 3,
      [Role.ADMIN]: 2,
      [Role.USER]: 1,
    };
    return hierarchy[role] >= hierarchy[requiredRole];
  };

  useEffect(() => {
    const initAuth = async () => {
      auth.initialize();
      const storedToken = auth.getToken();
      if (storedToken) {
        await decodeAndSetUser(storedToken);
      }
      setIsLoading(false);
    };

    // Setup Interceptors for Auth errors
    const responseInterceptor = client.interceptors.response.use((response) => {
      if (isLoggingOut.current) return response;
      if (response.status === 401) {
        logout();
      } else if (response.status === 403) {
        setAccessDenied(true);
      }
      return response;
    });

    const errorInterceptor = client.interceptors.error.use(
      (error, response) => {
        if (isLoggingOut.current) return error;
        const errorDetail = (error as any)?.detail || "";
        const isTokenExpired =
          response?.status === 401 &&
          (errorDetail === "Token expired" ||
            errorDetail.toLowerCase().includes("expired"));

        if (response?.status === 401 || isTokenExpired) {
          logout();
        } else if (response?.status === 403) {
          setAccessDenied(true);
        }
        return error;
      },
    );

    initAuth();

    return () => {
      client.interceptors.response.eject(responseInterceptor);
      client.interceptors.error.eject(errorInterceptor);
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      role,
      isAuthenticated: !!token,
      isLoading,
      accessDenied,
      login,
      logout,
      hasPermission,
      setAccessDenied,
    }),
    [user, token, role, isLoading, accessDenied],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const useHasPermission = (requiredRole: Role) => {
  const { hasPermission } = useAuth();
  return hasPermission(requiredRole);
};
