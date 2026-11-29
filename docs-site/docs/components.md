---
id: components
title: UI Component Library
sidebar_label: UI Components
---

This page covers the layout, task, account and administration components.

---

## 🎨 Conventions

Components use **shadcn/ui**-style primitives (in `src/components/ui`), **Lucide** icons and **Tailwind CSS 4**:

- **Responsive**: Layouts adapt to screen size with Tailwind breakpoints.
- **Accessibility**: Interactive controls have visible focus styles, form fields have labels, and icon-only buttons are given accessible names.
- **Themes**: Components use theme color variables, so they follow light and dark mode.

---

## 🏗️ Layout

```mermaid
graph TD
    A[DashboardLayout] -->|Mounts| B[Sidebar]
    A -->|Renders| C[Scrollable content area]
    B -->|Expanded| E[272px wide]
    B -->|Collapsed on large screens| D[80px wide]
    B -->|Contains| F[ThemeToggle or ThemeToggleCompact]
```

### 1. `DashboardLayout.tsx`

- Places the sidebar beside a scrollable content area.
- On large screens (`lg` and up) the sidebar is always visible. On smaller screens it is a drawer, opened from a header button.

### 2. `Sidebar.tsx`

- Links to the dashboard (named **Super User Control Center** for `SUPER`), **Identity & Access** (`ADMIN` and `SUPER`) and **My Profile**.
- Collapses on large screens. The width comes from the `--sidebar-width` variable (272px).
- Contains the theme controls, **Sign Out** and, when expanded, the user's name and role.

---

## ✅ Tasks (`src/components/tasks`)

- **`UserTaskView.tsx`**: Holds the task and form state and calls the SDK directly. It loads 100 tasks at a time and reloads the list after a change. Deleting asks for confirmation.
- **`TaskBoard.tsx`**: Shows the search box, task grid, loading and empty states, errors and **Load more**. Search matches titles and descriptions of **loaded tasks only**. There are no status tabs or priority filters.
- **`TaskCard.tsx`**: Shows title, description, priority, status and due date, with buttons to toggle completion, edit and delete.
- **`TaskForm.tsx`**: A dialog for title (required), description, priority (low, medium, high), status (pending, in progress, completed) and due date.

---

## 👤 Account Settings (`src/components/Profile.tsx`)

The `/profile` page has three cards:

- **Personal Profile**: Shows email, name and role. Only the **full name** can be edited here.
- **Security Credentials**: Changes the password. This signs the user out on every device, so the app returns to the login page.
- **Account Removal**: Information only. **Users cannot delete their own account**; they must ask an administrator. Deleting an account also permanently removes its tasks.

---

## 🛠️ Administrative Control Center (`src/components/admin`)

`SUPER` and `ADMIN` users get an administrative view. What they can do differs by role; see the [permission matrix](authentication.md#permission-matrix).

```mermaid
graph TD
    A[AdminDashboardView.tsx] -->|SUPER only| B[Intelligence tab: SuperAdminDashboard]
    A -->|SUPER only| L[System Logs tab: SystemErrorLogs]
    A --> V[Activity tab: AdminActivityDashboard]
    A --> C[Users tab: AdminUserTable]
    A -->|Opens| D[CreateAdminForm]
    A -->|Opens| E[DeleteUserConfirmModal]
```

### 1. `AdminDashboardView.tsx`

- Switches between the tabs above. `SUPER` users start on **Intelligence**, `ADMIN` users on **Activity**; the `/users` route opens **Users**.
- Opens the create dialog from **Provision Admin** (`SUPER`) or **Provision User** (`ADMIN`), and the delete dialog from the user table.

### 2. `AdminUserTable.tsx`

- Lists accounts 10 per page, excluding your own. `ADMIN` users do not see `SUPER` accounts.
- Offers an **Active / Inactive** selector and a delete button. A `SUPER` user can use them on any listed account; an `ADMIN` only on regular users.
- Search, role filtering and column sorting apply to the **current page only**.

### 3. `activity/AdminActivityDashboard.tsx`

- The **Activity** tab, titled **Platform Pulse**, for `ADMIN` and `SUPER` users. It loads `GET /api/v1/admin/dashboard/stats` with TanStack Query.
- Shows two cards (**User Base** and **Daily Velocity**, the activity count for 24 hours), a 7-day trend chart (`EngagementChart`) and a ranking of the most active users (`UserLeaderboard`).

### 4. `CreateAdminForm.tsx`

- A dialog for full name, email and a temporary password. It has no role selector: a `SUPER` user creates an `ADMIN`, and an `ADMIN` creates a `USER`.
- Relies on required fields and the browser's email check, and shows errors returned by the backend (for example, a duplicate email).

### 5. `DeleteUserConfirmModal.tsx`

- Asks the administrator to re-enter **their own password**, which it checks by calling the sign-in endpoint, before deleting the account.
- This prompt is a frontend safeguard only: the backend's delete endpoint checks the caller's role, not the password. The check also counts toward the sign-in rate limit and account lockout.
- Deleting a user also deletes their tasks.
