---
id: authentication
title: Authentication & Security
sidebar_label: Authentication
---

This guide covers roles, the session lifecycle, token refresh, password flows and route protection.

---

## 👥 Role Hierarchy

The application establishes a clear hierarchical access control model represented by the `Role` enum in [src/contexts/AuthContext.tsx](https://github.com/mobitrendz/react-frontend-template/blob/develop/src/contexts/AuthContext.tsx):

```typescript
export enum Role {
  SUPER = "SUPER",
  ADMIN = "ADMIN",
  USER = "USER",
}
```

### Permission Matrix

The **backend** enforces these rules. The frontend hides or disables actions to match, but it is not a security boundary.

| Action                                   | `SUPER`   | `ADMIN`                 | `USER`    |
| :--------------------------------------- | :-------- | :---------------------- | :-------- |
| View users                               | Everyone  | Everyone except `SUPER` | Self only |
| Create users                             | Any role  | `USER` only             | No        |
| Update or deactivate **other** users     | Anyone    | `USER` accounts only    | No        |
| Delete **other** users                   | Anyone    | `USER` accounts only    | No        |
| Change a user's role                     | Yes       | No                      | No        |
| Change own role or active status         | Yes (API) | No                      | No        |
| Delete own account                       | No        | No                      | No        |
| Edit own profile and change own password | Yes       | Yes                     | Yes       |
| See tasks                                | All       | Own and regular users'  | Own       |

The UI is narrower than the API in places:

- The create dialog has no role selector. For a `SUPER` user it always creates an `ADMIN`; for an `ADMIN` it always creates a `USER`.
- The user table has no role editor, and it does not list your own account.
- The **Intelligence** and **System Logs** tabs are shown to `SUPER` users only.

Within the frontend, `hasPermission()` treats roles as a linear hierarchy (`SUPER` > `ADMIN` > `USER`).

---

## 🔄 Authentication Context (`AuthProvider`)

`<AuthProvider />` holds the session state and exposes it through the `useAuth()` hook.

### Context Properties

| Property Name                | Data Type            | Purpose                                                                                   |
| :--------------------------- | :------------------- | :---------------------------------------------------------------------------------------- |
| `user`                       | `UserPublic \| null` | The signed-in user's profile.                                                             |
| `token`                      | `string \| null`     | The access token the session **started** with. It is not updated by background refreshes. |
| `role`                       | `Role \| null`       | The resolved role of the user.                                                            |
| `isAuthenticated`            | `boolean`            | Computed from `!!token`.                                                                  |
| `isLoading`                  | `boolean`            | `true` while the stored session is being restored at startup.                             |
| `accessDenied`               | `boolean`            | `true` after the API answers `403 Forbidden`.                                             |
| `login(token, refreshToken)` | `function`           | Stores the tokens and loads the profile.                                                  |
| `logout(reason)`             | `function`           | Clears the session. See [Signing Out](#-signing-out).                                     |
| `hasPermission(role)`        | `function`           | Whether the current role is at or above the given role.                                   |
| `setAccessDenied(value)`     | `function`           | Used to dismiss the access-denied dialog.                                                 |

---

## 🎟️ Tokens and Session Startup

Signing in (`POST /api/v1/login/access-token`) returns an access token and a refresh token. [src/lib/auth.ts](https://github.com/mobitrendz/react-frontend-template/blob/develop/src/lib/auth.ts) stores them in `localStorage` as `auth_token` and `refresh_token`. Any script running on the page can read `localStorage`, so protecting the app against cross-site scripting (XSS) matters.

Token lifetimes are backend settings. The backend template defaults to 30 minutes for access tokens and 7 days for refresh tokens.

```mermaid
graph TD
    A[Launch App] --> B{Access token in localStorage?}
    B -->|No| H[Finish loading; protected routes redirect to Login]
    B -->|Yes| C[Set Authorization header on the API client]
    C --> D[Call GET /api/v1/users/me]
    D -->|Success| E[Store profile and role]
    D -->|401| R[Try a token refresh]
    R -->|Refreshed| D
    R -->|Cannot refresh| X[Sign out]
```

### Profile Fallback

If the profile request returns no data, `AuthProvider` decodes the stored token with `jwt-decode` so that it can still set a user. A `401` still signs the user out.

:::caution
The backend template's access tokens carry no role, email or name (only the user ID and standard token claims). With that backend, the fallback produces a placeholder profile with the `USER` role and an empty email and name. It is **not** an offline mode.
:::

---

## ♻️ Automatic Token Refresh

Every SDK request goes through `authFetch` in `src/lib/auth.ts`. When an authenticated request returns `401`:

1. It sends the stored refresh token to `POST /api/v1/login/refresh-token`.
2. On success, it stores the new tokens and retries the original request **once**.
3. If it cannot refresh, it returns the original `401`, and the interceptor below signs the user out.

Requests that get a `401` at the same time share a single refresh. The sign-in and refresh endpoints are never retried.

---

## 🛡️ API Response Interceptors

`AuthProvider` registers response and error interceptors on the API client.

- **`401 Unauthorized`**: Reaches the interceptor only after `authFetch` has returned it. It calls `logout()`, which redirects to `/login?expired=true`.
- **`403 Forbidden`**: Sets `accessDenied`, which shows an **Access Forbidden** dialog (`AccessDeniedOverlay` in `src/App.tsx`). Its only action is **Dismiss**.

---

## 🚪 Signing Out

| Call                         | Calls the backend logout endpoint? | Redirects to                   |
| :--------------------------- | :--------------------------------- | :----------------------------- |
| `logout("signed_out")`       | Yes                                | `/login`                       |
| `logout("password_changed")` | No (sessions are already revoked)  | `/login?password_changed=true` |
| `logout()` or `"expired"`    | No                                 | `/login?expired=true`          |

All three clear both tokens. The redirect uses `window.location.replace` and is skipped if you are already on `/login`.

:::note
`POST /api/v1/login/logout` revokes every access and refresh token of the user, so **Sign Out signs the user out on all devices**. If that request fails, the browser session is still cleared.
:::

---

## 🔑 Sign-up and Passwords

- **Sign-up**: The login page can switch to registration. New accounts always get the `USER` role.
- **Forgot password** (`/forgot-password`): Requests a recovery email. The backend's response does not reveal whether the address is registered.
- **Reset password** (`/reset-password?token=…`): The page the email links to. It removes the token from the address bar, then sets the new password (at least 8 characters in the UI). The token is single-use, and a reset signs out every session.
- **Change password** (on `/profile`): Requires the current password and signs out every session.
- **Sign-in errors**: The login page has specific messages for rate limiting (`429`) and inactive accounts. For a locked account (`423`) it shows the backend's message and a reset-password link. By default, the backend template locks an account for 15 minutes after 5 failed attempts.

---

## 🛣️ Route Guards (`ProtectedRoute`)

Specific routes in the application structure are protected by the `<ProtectedRoute />` wrapper:

```typescript
// Example: Restricting routes to administrators
<Route
  path="/users"
  element={
    <ProtectedRoute requiredRole={Role.ADMIN}>
      <Dashboard defaultView="admin" />
    </ProtectedRoute>
  }
/>
```

### Processing Algorithm

1. Checks the `isLoading` state variable. Displays a centered animated spinning loader if loading.
2. If `isAuthenticated` is `false`, it saves the current location path to React Router state and performs a redirect to `/login`.
3. If a `requiredRole` is declared, it executes `hasPermission(requiredRole)`.
4. If permissions are insufficient, it shows an **Access Denied** panel with the required role and a "Go Back" button.
