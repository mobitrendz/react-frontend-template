# React 19 + FastAPI Frontend Template

![Frontend Code Quality](https://github.com/mobitrendz/react-frontend-template/actions/workflows/frontend.yml/badge.svg?branch=develop)
![Test Coverage](https://github.com/mobitrendz/react-frontend-template/actions/workflows/coverage.yml/badge.svg?branch=develop)
![Coverage Percentage](https://img.shields.io/badge/coverage-93.38%25-brightgreen)

A React 19 frontend template that pairs with the [FastAPI Backend Template](https://github.com/mobitrendz/fastapi-backend-template). It includes authentication, task management, role-based administration, a generated API client and unit tests.

### 🔗 Related Repositories & Documentation

- **Live Documentation**: [Docusaurus Developer Docs](https://mobitrendz.github.io/react-frontend-template/)

- **Backend Template**: [FastAPI Backend Template](https://github.com/mobitrendz/fastapi-backend-template)

- **Expo Template**: [Expo Mobile App Template](https://github.com/mobitrendz/expo-mobile-template)

## 🛠 Tech Stack

- **Frontend**: React 19 (TypeScript)
- **State Management**: TanStack Query (React Query)
- **Routing**: React Router 7
- **UI Components**: shadcn/ui + Lucide Icons
- **Build Tool**: Vite 8
- **Styling**: Tailwind CSS 4
- **Validation**: Zod
- **Testing**: Vitest + RTL

## 🏗️ Design Choices

- **🔄 Server State**: **TanStack Query** is set up for caching, loading and error state. The admin user list and activity views and the sign-in forms use it; other screens call the SDK directly.
- **🛡️ Environment Validation**: **Zod** validates `VITE_API_URL` and `VITE_ENV` when the app loads. Missing values use defaults; invalid values stop the app.
- **🎨 UI**: **shadcn/ui** and **Tailwind CSS 4**, with light, dark and system themes and Lucide icons.
- **🧬 Contract-First SDK**: A typed API client generated from the FastAPI OpenAPI schema.

## 🚀 Key Features

### 💻 Frontend & User Experience

- **🔒 Authentication**: Sign-in, public sign-up, password recovery and reset, and automatic access-token refresh.
- **🛣 Routing**: Dashboard, profile, user administration and password recovery pages with React Router 7.
- **✅ Task Management**: Create, edit, complete and delete tasks with a priority, status and due date. Search covers the loaded tasks.
- **👤 Account Settings**: Update your name and change your password. Users cannot delete their own account; an administrator with permission to manage it must do so.
- **🌓 Themes**: Light, dark and system modes.

### 🛠 Administrative Controls

- **👥 User Management**: An admin view of the accounts your role can see. `SUPER` users also get system metrics and error logs.
- **⚡ Status Control**: Activate or deactivate accounts. A `SUPER` user can manage any other account; an `ADMIN` only regular users.
- **➕ Account Creation**: A `SUPER` user creates administrator accounts; an `ADMIN` creates regular user accounts.
- **🗑️ Account Deletion**: Administrators delete accounts they are allowed to manage, after re-entering their own password. The user's tasks are deleted too.
- **🔍 Search & Filter**: Search users and filter them by role, within the current page of results.

## 🧪 Unit Testing & Quality Assurance

Tests run with Vitest. Pre-commit hooks and CI enforce [coverage thresholds](./docs-site/docs/testing.md#-code-coverage).

### Test Coverage Status

<!-- START_COVERAGE_TABLE -->

| Category       | Coverage   |
| :------------- | :--------- |
| **Statements** | **93.38%** |
| **Lines**      | **94.72%** |
| **Functions**  | **93.91%** |
| **Branches**   | **86.04%** |

<!-- END_COVERAGE_TABLE -->

The badge and table are **not** updated automatically. To refresh them:

```bash
npm run test:coverage && node scripts/update-readme.js && npx prettier --write README.md
```

### What the Tests Cover

- **🔐 Authentication**: Sign-in, token handling, password recovery and route protection.
- **👤 Profile**: Profile updates and password changes, and that no self-service account deletion is offered.
- **✅ Tasks**: Task creation, editing, deletion and search.
- **🛠️ Administration**: User creation, deletion and status changes, system metrics and error logs.
- **🛡️ Error Handling**: The error boundary and API error extraction.

### Testing Stack

- **Vitest** with **React Testing Library** and **JSDOM**.

### Testing Workflow

1.  **Watch Mode**:
    ```bash
    npm test
    ```
2.  **Full Run with Thresholds** (what the pre-commit hook runs):
    ```bash
    npm run test:run
    ```
3.  **Coverage Report** (HTML report in `/coverage`; does not enforce thresholds):
    ```bash
    npm run test:coverage
    ```
4.  **Formatting Check**:
    ```bash
    npm run format:check
    ```

## 🛡️ Automated Quality Checks

### API Client Sync Check

The `frontend.yml` GitHub Actions workflow regenerates the client from the committed `openapi.json` and fails if `src/client` changes. It **does not** compare against a running or newer backend: after a backend change, [update `openapi.json`](./docs-site/docs/api.md#-updating-after-a-backend-change) first.

### Local Git Hooks

Once installed, **pre-commit** runs file hygiene checks, Prettier, ESLint, TypeScript type-checking and the tests with coverage thresholds. Hooks run only when matching files are staged. CI runs them on all files.

## 🏁 Getting Started

### Prerequisites

1.  **Node.js**: the version in `.nvmrc` (22.14.0).
2.  **pre-commit**: needed only for the Git hooks. It requires Python; CI uses 3.12.
3.  **Backend**: the FastAPI backend running (default: `http://localhost:8000`).

### 🚀 Quick Start

1.  **Install dependencies**:
    ```bash
    npm install
    ```
2.  **Start development**:
    ```bash
    npm run dev
    ```
3.  **Optional, set up the Git hooks**:
    ```bash
    pipx install pre-commit   # or: uv tool install pre-commit
    pre-commit install
    ```

The API client is already committed. You only need `npm run generate-client` after the API schema changes.

> [!TIP]
> The app defaults to `http://localhost:8000` for the backend. To change this, see the [Environment Configuration](#-environment-configuration) section below.

## ⚙️ Environment Configuration

The defaults work for local development. To change them, create a `.env` file:

```bash
cp .env.example .env
```

### Configuration Options

| Variable       | Description                            | Default                 |
| :------------- | :------------------------------------- | :---------------------- |
| `VITE_API_URL` | The base URL for your FastAPI backend. | `http://localhost:8000` |
| `VITE_ENV`     | Current execution environment.         | `development`           |

## 🧬 API Integration (@hey-api/openapi-ts)

This project uses `@hey-api/openapi-ts` to generate a typed SDK, with **TanStack Query** support.

### Usage Example

For each endpoint, the generator also emits TanStack Query **option helpers** that you pass to `useQuery` or `useMutation`:

```typescript
import { useQuery } from "@tanstack/react-query";
import { readTodosApiV1TodosGetOptions } from "./client/@tanstack/react-query.gen";

const { data, isLoading, error } = useQuery(
  readTodosApiV1TodosGetOptions({ query: { skip: 0, limit: 100 } }),
);
// data?.data is the list of tasks; data?.count is the total
```

> [!IMPORTANT]
> Calling an SDK function such as `readTodosApiV1TodosGet()` directly does **not** throw on an HTTP error. It returns `{ data, error }`. If you call it inside your own `queryFn`, throw the `error` (or pass `throwOnError: true`), or TanStack Query treats the failed request as a success. The option helpers already do this.

See [API & SDK Integration](./docs-site/docs/api.md) for mutations and the direct SDK style.

## 📂 Project Structure

- `docs-site/`: Docusaurus documentation website source code and markdown guides.
- `src/client/`: Auto-generated API client and TanStack Query option helpers.
- `src/components/ui/`: shadcn/ui primitives (Button, Input, Card, etc.).
- `src/lib/`: Shared utilities (authentication, error handling, class names, chart styling).
- `src/env.ts`: Zod-validated environment schema.
- `src/index.css`: Tailwind 4 design system.

## 🚢 Deployment

`npm run build` writes a static single-page app to `dist/`. For AWS (S3 + CloudFront), [`deploy-aws.yml`](./.github/workflows/deploy-aws.yml) builds and uploads it from `v*.*.*` tags on `master`, pushed or run manually. The AWS resources come from the backend template's Terraform. See [Deploying the App](./docs-site/docs/getting-started.md#-deploying-the-app) for the setup and other hosts.

## 📖 Developer Documentation (Docusaurus)

Developer documentation lives in `/docs-site` and is built with **Docusaurus**.

The live hosted version of this documentation is available at **[https://mobitrendz.github.io/react-frontend-template/](https://mobitrendz.github.io/react-frontend-template/)**.

To run or build the documentation site locally from the root folder:

```bash
# Start the local Docusaurus development server
npm run docs:dev

# Build the static documentation website
npm run docs:build

# Clear Docusaurus build caches
npm run docs:clear
```

---

Refer to [CONTRIBUTING.md](./CONTRIBUTING.md) for contribution guidelines.

## 📋 Release Notes

See the full [Release Notes](./RELEASE_NOTES.md) for a detailed history of changes.

## ⚖️ License

This project is licensed under the MIT License.

## 💡 Inspiration

This project is heavily inspired by the official [full-stack-fastapi-template](https://github.com/fastapi/full-stack-fastapi-template) in the FastAPI repository. It builds on those concepts with a newer toolchain.
