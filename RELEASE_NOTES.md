# Release Notes

## Unreleased: FastAPI backend 0.3.0 compatibility

Requires the FastAPI backend template **0.3.0** or later.

### Added

- **Refresh tokens**: expired access tokens are renewed in the background and the request is retried, so sessions last for the refresh token's lifetime (7 days by default) instead of 30 minutes.
- **Server-side logout**: "Sign out" calls `POST /login/logout`, which revokes the user's tokens on all devices.
- **Password reset**: "Forgot password?" on the login page, a `/forgot-password` page, and the `/reset-password?token=…` page that the recovery email links to.
- **Task pagination**: tasks load 100 at a time with a "Load more" button and a "Showing X of Y" count.
- Login messages for account lockout (with a link to reset the password) and rate limiting.
- A refresh button on the admin Users tab, for changes made elsewhere (new sign-ups, other admins).
- In-app toasts (`sonner`) and an accessible confirmation dialog (Radix Alert Dialog) replace the browser `alert()` and `confirm()` boxes.
- **Design system components** (current shadcn style): `Alert`, `Dialog`, `Textarea`, `NativeSelect`, `Skeleton`, `Empty`, plus app-level `PageHeader`, `RoleBadge` and a shared `AuthLayout` for the sign-in pages. `Badge` gains soft `primary`, `success`, `warning`, `info` and `danger` variants; `Button` gains `icon-sm` and `icon-lg` sizes; `Card` gains `CardAction`.
- **Status and chart tokens**: `success`, `warning`, `info` (with `-foreground`) and `chart-1` to `chart-5`, each checked for WCAG AA contrast in both themes.
- **Visual refresh**:
  - The **Geist** font (and Geist Mono for code), self-hosted through `@fontsource-variable`, so there are no font CDN requests.
  - An **OKLCH** color palette: neutrals with a faint indigo tint, and status colors with matched lightness per theme. Every text pair passes WCAG AA, including status text inside its own tint.
  - Sidebar tokens (`sidebar`, `sidebar-accent`, `sidebar-border`) give the navigation its own surface.
  - `color-scheme` per theme, so native date pickers, selects and scrollbars match dark mode.

### Changed

- **Hosting moved from Vercel to AWS** (S3 + CloudFront, free tier): `.github/workflows/deploy-aws.yml` builds the app and uploads it to S3 on every `v*.*.*` tag on `master`; other branches and tags are refused. The API is served from the same CloudFront domain, so `VITE_API_URL` is the app's own URL. See "Deploying the App" in the docs.

- **Request ID** in each system log's details, to match an error to the backend's application logs.
- **System logs paging and search** now run on the server, so every recorded error is reachable, not just the newest 50. Requires a backend whose `/admin/dashboard/logs` endpoint is paginated (`page`, `size`, `q`).
- **System logs tab**: removed the log-level filter (the backend records only unhandled `ERROR` crashes, so Critical/Warning/Info never matched) and the "Live Monitoring Enabled" indicator (the list only refreshes on demand). The empty state now explains that only unhandled server errors are shown.
- Regenerated the API client from the backend's `openapi.json`, which is now committed; `npm run generate-client` formats its output with Prettier so the CI sync check passes.
- The profile page reads and updates the user through `GET`/`PATCH /users/me`.
- Changing or resetting the password signs the user out with a "Password changed" message, because the backend revokes every session.
- API errors (duplicate email, wrong password, permission errors) are shown instead of being silently ignored on the profile and admin screens.
- The admin user table reads the typed `Page` response (`items`, `total`, `pages`) and mirrors the backend's management rules.
- Every page is built from the shared components and theme tokens: no hard-coded palette colors, hex values or legacy CSS variables remain, and corners follow one scale (`rounded-md` controls, `rounded-xl` cards and dialogs).
- The task form, "provision user" form and delete-user confirmation are proper modal dialogs (focus trap, Escape to close, focus returns to the trigger).
- Light-mode primary moved from indigo-500 to indigo-600 so primary-colored text passes WCAG AA (4.47:1 → 6.3:1).
- The sign-in page no longer shows an "Or continue with" divider, since there are no other sign-in methods.
- **Type and spacing**:
  - Section titles are smaller than page titles (`text-lg` under a `text-2xl` page title).
  - Headings use semibold weight, tighter tracking and balanced line breaks.
  - The radius is 0.625rem; cards have lighter shadows.
  - Sidebar items are a compact 36px with 16px icons.
- Alerts for success, warning and info keep the status color for the icon and title, and use neutral body text. Outline buttons use the shadcn dark-mode style.

### Fixed

- Creating or deleting a user on the Users tab could leave the list unchanged for up to 5 minutes; every change now refreshes it.
- Page entrance animations never ran: `tw-animate-css` was missing, so classes like `animate-in fade-in` produced no CSS. They now run, and are switched off when the OS "reduce motion" setting is on.
- Error text in the destructive red was unreadable in dark mode (2:1 contrast) and below the WCAG AA minimum in light mode (3.8:1); both themes now pass.
- Tailwind `dark:` classes now follow the in-app theme toggle instead of only the OS setting.
- Saving a task ignored API errors and closed the form; it now shows the error and keeps what was typed.
- Invisible UI: the admin KPI icons were drawn in their own background color (a Tailwind v3 `bg-opacity` class), the access-denied "Go Back" button and spinner were white on light grey, and the negative-trend color used a class that doesn't exist.
- A bare `border` was drawn in the text color (Tailwind v4's default); it now uses the theme border.
- Keyboard and screen-reader access: sortable user-table headers are buttons with `aria-sort`, log rows have an expand button with `aria-expanded`, and icon-only buttons (task toggle, menu, theme, pager, delete) have accessible names.
- The "Filter" button next to task search did nothing and was removed.

### Removed

- Vercel's SPA rewrite in `vercel.json`: a CloudFront Function now provides the fallback (`/reset-password` serves `index.html`). The file now only turns off Vercel's Git deployments.

- Self-service account deletion: the backend no longer allows users to delete their own account; an administrator must do it.

## v1.0.0: The 2026 Modernization Update

We are excited to announce the first major public release of the **MobiTrendz React Frontend Template**. This update transforms the project into a state-of-the-art foundation for building full-stack applications with React 19 and FastAPI.

## 🚀 New Features & Architectural Upgrades

### 🔄 Server-State Orchestration with TanStack Query

- Full integration of **TanStack Query (React Query)** for all API interactions.
- Automatic caching, background revalidation, and declarative loading/error states.
- Pre-configured `@hey-api/openapi-ts` plugin for auto-generating type-safe Query hooks.

### 🎨 Premium Design System with shadcn/ui

- Foundation built on **shadcn/ui** and **Tailwind CSS 4**.
- Reusable primitives: `Button`, `Input`, `Label`, `Card`, `Table`, and `Badge`.
- Brand new, high-performance dark-mode design for the **Login** and **Admin Directory** views.

### 🛡️ Type-Safe Environment & Contract Guards

- **Zod-validated Configuration**: The application now validates environment variables at startup, preventing configuration errors in production.
- **API Guardrails**: New CI/CD workflow that verifies synchronization between the frontend SDK and the backend's OpenAPI schema.

### 🐛 Improved Error Handling

- Centralized `extractApiError` utility that parses FastAPI's `detail` and Pydantic validation error objects into human-readable messages.

## 🛠 Fixes & Refinements

- **Rebranding**: Standardized the application name as "MobiTrendz" across the UI and documentation.
- **Stability**: Refactored dashboard tests for better reliability and resolved timing-based flakiness in the Profile view.
- **Security**: Restricted Super User account deletion and added protection UI blocks.

## 📚 Documentation

- Added a comprehensive `CONTRIBUTING.md` for open-source participation.
- Updated `README.md` with modern usage examples and tech stack details.

---

_Thank you for using MobiTrendz!_ 🚀
