---
id: testing
title: Quality Assurance & Testing Guide
sidebar_label: Testing
---

This guide covers the test setup, the shared render helper, coverage thresholds, Git hooks and GitHub Actions.

---

## 🧪 Testing Infrastructure

Tests use **Vitest** and **React Testing Library (RTL)**.

### Test Environment Profile

The configuration defined in [vite.config.js](https://github.com/mobitrendz/react-frontend-template/blob/develop/vite.config.js) details:

- **DOM**: `jsdom` provides a simulated browser environment.
- **Globals Execution**: `globals: true` configuration, enabling test hooks (`describe`, `test`, `expect`, `beforeEach`) to be referenced globally across files.
- **Setup file**: `./src/test/setup.ts` adds the jest-dom matchers and mocks `localStorage` and `window.matchMedia`. Before each test it empties the mock storage and clears mock call history.
- **Timeout**: `testTimeout: 10000` (10 seconds).

---

## 🧬 Custom Rendering Utilities (`test-utils.tsx`)

Components often need routing, query and theme providers. A shared render helper supplies them: see [src/test-utils.tsx](https://github.com/mobitrendz/react-frontend-template/blob/develop/src/test-utils.tsx):

```typescript
const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
  const queryClient = createTestQueryClient();
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="test-theme">
        <MemoryRouter>{children}</MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
};
```

### Context Isolation Features

1.  **No retries**: Queries and mutations fail immediately.
2.  **Separate cache**: Each render creates its own `QueryClient`.
3.  **Router**: Children are wrapped in a `MemoryRouter`.
4.  **Same API**: The module re-exports RTL, with `render` replaced by the wrapped version. It does not include `AuthProvider`.

---

## 📈 Code Coverage

`npm run test:run` fails if coverage drops below these thresholds:

| Category   | Minimum |
| :--------- | :------ |
| Statements | 92%     |
| Lines      | 92%     |
| Functions  | 85%     |
| Branches   | 80%     |

Coverage includes `src/**/*.ts` and `src/**/*.tsx`, except test files, `src/test/**`, the generated `src/client/**` and `src/main.tsx`.

### Commands

- **Watch mode**:
  ```bash
  npm test
  ```
- **Single run with thresholds**:
  ```bash
  npm run test:run
  ```
- **HTML report** in `coverage/` (no thresholds):
  ```bash
  npm run test:coverage
  ```

---

## 🛡️ Pre-Commit Hooks

After `pre-commit install`, these run on each commit:

```mermaid
graph TD
    A[git commit] --> B[File checks: whitespace, end of file, YAML, large files]
    B --> C[Prettier]
    C --> D[ESLint]
    D --> E[Type check: tsc --noEmit]
    E --> F[Tests with coverage thresholds]
    F --> R{Any hook failed?}
    R -->|No| G[Commit created]
    R -->|Yes| H[Commit stopped]
```

Each hook runs only when matching files are staged. Prettier and the file checks may modify files; review and stage those changes, then commit again.

---

## ⚙️ GitHub Actions

| Workflow         | Runs on                                                           | What it does                                                                                                                 |
| :--------------- | :---------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------- |
| `frontend.yml`   | Pushes and pull requests to `master`, `stage`, `develop`          | Runs all pre-commit hooks on all files, then the [API client sync check](api.md#️-cicd-api-schema-integrity-check).           |
| `coverage.yml`   | Pushes and pull requests to `master`, `stage`, `develop`          | Runs `npm run test:coverage`. It does not enforce thresholds or update the README figures.                                   |
| `deploy-aws.yml` | `v*.*.*` tags on `master`, pushed or run manually                 | Builds the app, uploads it to S3 and invalidates CloudFront. See [Deploying the App](getting-started.md#-deploying-the-app). |
| `docs.yml`       | Pull requests to `master`, `stage`, `develop`; pushes to `master` | Builds this site. A push to `master` also deploys it to GitHub Pages.                                                        |
