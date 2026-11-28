---
id: architecture
title: Architecture Overview
sidebar_label: Architecture
---

This page covers the folder layout, startup sequence, routing and styling.

---

## 📂 Project Directory Structure

```text
├── .env.example              # Template for environment variables
├── .nvmrc                    # Node.js version (22.14.0)
├── docs-site/                # This Docusaurus site
├── openapi.json              # Committed backend API schema
├── openapi-ts.config.ts      # API client generator configuration
├── package.json              # Scripts and dependencies
├── scripts/                  # Utility scripts (README coverage update)
├── tsconfig.json             # TypeScript configuration
├── vercel.json               # SPA rewrite for Vercel
├── vite.config.js            # Vite, Tailwind and Vitest configuration
└── src
    ├── App.tsx               # Providers and routes
    ├── config.ts             # API base URL helper
    ├── env.ts                # Environment validation (Zod)
    ├── index.css             # Tailwind CSS 4 setup and theme variables
    ├── main.tsx              # Entry point
    ├── test-utils.tsx        # Test render helper
    ├── assets                # Images
    ├── client                # Generated API client (do not edit)
    │   ├── @tanstack         # TanStack Query option helpers
    │   ├── client            # Fetch client
    │   ├── core              # Shared client internals
    │   ├── sdk.gen.ts        # One function per endpoint
    │   └── types.gen.ts      # Request and response types
    ├── components
    │   ├── Login.tsx         # Sign-in and sign-up
    │   ├── Dashboard.tsx     # Chooses the task or admin view
    │   ├── Profile.tsx       # Name and password settings
    │   ├── ErrorBoundary.tsx # Catches render errors
    │   ├── ThemeToggle.tsx   # Theme controls
    │   ├── admin             # Admin tabs, user table, dialogs, metrics, logs
    │   ├── auth              # ProtectedRoute and password recovery pages
    │   ├── layout            # DashboardLayout and Sidebar
    │   ├── tasks             # Task view, board, cards and form
    │   └── ui                # shadcn/ui-style primitives
    ├── contexts              # AuthContext and ThemeContext
    ├── lib                   # Auth/token handling, errors, charts, utilities
    ├── test                  # Vitest setup
    └── types                 # Hand-written types
```

Tests sit next to the code they cover, as `*.test.ts(x)` files.

---

## ⚡ Startup Sequence

```mermaid
graph TD
    A[index.html] -->|Loads| B[src/main.tsx]
    B -->|1. Imports are evaluated| D[src/env.ts validates the environment]
    D -->|2. Runs| C[auth.initialize]
    C -->|3. Creates| E[QueryClient]
    E -->|4. Renders| Q[QueryClientProvider and Query DevTools]
    Q --> F[App]
    F --> G[ErrorBoundary]
    G --> H[ThemeProvider]
    H --> I[AuthProvider]
    H --> T[Toaster]
    I --> J[BrowserRouter and Routes]
```

### 1. `src/main.tsx`

- Calls `auth.initialize()`, which sets the API client's base URL, installs `authFetch` and adds the stored token, if any.
- Creates the `QueryClient`: `staleTime` of 5 minutes, 1 retry and `refetchOnWindowFocus: false`.
- Renders the app inside `QueryClientProvider`.

### 2. `src/App.tsx`

- Wraps the app in `ErrorBoundary`, `ThemeProvider` and `AuthProvider`.
- Defines the routes and the access-denied dialog.

An invalid environment fails during step 1, before React renders, so `ErrorBoundary` does not catch it. The error appears in the browser console.

---

## 🛣️ Routing (React Router 7)

| Path               | Access              | Shows                               |
| :----------------- | :------------------ | :---------------------------------- |
| `/login`           | Public              | Sign-in and sign-up                 |
| `/forgot-password` | Public              | Request a password reset email      |
| `/reset-password`  | Public (with token) | Set a new password                  |
| `/`                | Signed in           | `Dashboard`                         |
| `/profile`         | Signed in           | `Profile` inside the sidebar layout |
| `/users`           | `ADMIN` or `SUPER`  | `Dashboard` on the Users tab        |
| `*`                | —                   | Redirects to `/`                    |

Signed-in routes use [`ProtectedRoute`](authentication.md#️-route-guards-protectedroute).

---

## 🎨 Styling (Tailwind CSS 4 + shadcn/ui)

### 1. Setup

`src/index.css` imports `tailwindcss` and `tw-animate-css`. Vite processes it with the `@tailwindcss/vite` plugin. The self-hosted Geist fonts are imported in `main.tsx`.

### 2. Theme Variables

An `@theme inline` block maps CSS variables to Tailwind color, font and radius utilities:

```css
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-primary: var(--primary);
  /* … */
}
```

### 3. Light and Dark Colors

Colors are defined in **OKLCH** in two blocks, `:root` (light) and `.dark`. For example, `--primary` is `oklch(0.51 0.24 277)` in light mode and `oklch(0.72 0.16 277)` in dark mode. Change colors in `src/index.css` rather than hardcoding them in components.

A `@custom-variant` makes Tailwind's `dark:` utilities follow the `.dark` class. `ThemeProvider` sets that class from the chosen theme. The default is **system**, and the choice is saved in `localStorage` as `MobiTrendz-theme`. In system mode, a change to the OS theme applies after the page reloads.

### 4. Motion

Entrance and exit animations come from `tw-animate-css` and are disabled when the OS asks for reduced motion. That setting does not affect spinners, skeletons or the `framer-motion` animations in the theme toggle.
