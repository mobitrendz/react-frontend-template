---
id: api
title: API Contract & SDK Integration
sidebar_label: API & SDK
---

This guide covers client generation, authorization headers, usage examples and the CI sync check.

---

## 🧬 OpenAPI Contract-First Strategy

To keep the frontend and backend in step, the request functions and API types are generated from the FastAPI OpenAPI schema instead of being written by hand.

```mermaid
graph LR
    A[FastAPI Backend Server] -->|Generates openapi.json| B[openapi.json URL / local file]
    B -->|Hey-API SDK compiler| C[src/client/ Directory]
    C -->|Auto-Generated| D[Type-Safe SDK Services]
    C -->|Auto-Generated| E[TanStack Query Option Helpers]
    C -->|Auto-Generated| F[Strict TypeScript Types]
```

---

## ⚙️ Hey API Code Generator Configuration

SDK compilation is orchestrated by `@hey-api/openapi-ts` through [openapi-ts.config.ts](https://github.com/mobitrendz/react-frontend-template/blob/develop/openapi-ts.config.ts).

### Configuration Options

The compilation options are configured as follows:

```typescript
import { defineConfig } from "@hey-api/openapi-ts";
import { existsSync } from "node:fs";

const input = existsSync("./openapi.json")
  ? "./openapi.json"
  : "http://localhost:8000/openapi.json";

export default defineConfig({
  input,
  output: "src/client",
  plugins: [
    "@hey-api/client-fetch",
    "@hey-api/typescript",
    {
      name: "@hey-api/sdk",
      asSDK: true,
    },
    "@tanstack/react-query",
  ],
});
```

### What Gets Generated

1.  **Schema source**: `./openapi.json` if the file exists; otherwise `http://localhost:8000/openapi.json`. The generator does not read `VITE_API_URL`.
2.  **Types**: `src/client/types.gen.ts`.
3.  **SDK functions**: One per operation, in `src/client/sdk.gen.ts`.
4.  **TanStack Query helpers**: Query options, query keys and mutation options in `src/client/@tanstack/react-query.gen.ts`. These are not React hooks.

### 🔁 Updating After a Backend Change

Because the committed `openapi.json` takes priority, running the generator alone does **not** pick up backend changes.

1.  In the backend repository, export the schema:
    ```bash
    uv run python scripts/export-openapi.py openapi.json
    ```
2.  Copy that file over the frontend's `openapi.json`.
3.  In the frontend, regenerate the client and check for type errors:
    ```bash
    npm run generate-client
    npm run type-check
    ```
4.  Commit `openapi.json` and `src/client` together.

---

## 🔒 SDK Authorization Header Binding

The shared client in `src/client/client.gen.ts` is configured at runtime by [src/lib/auth.ts](https://github.com/mobitrendz/react-frontend-template/blob/develop/src/lib/auth.ts). Don't edit generated files.

- **`auth.initialize()`**: Sets the base URL from `VITE_API_URL`, routes requests through `authFetch`, and adds `Authorization: Bearer <token>` if a token is stored.
- **`auth.setToken()`** and **`auth.setRefreshToken()`**: Store the tokens; `setToken()` also updates the header.
- **`auth.clearToken()`**: Removes both tokens and the header.
- **`authFetch`**: Refreshes an expired access token and retries the request once. See [Automatic Token Refresh](authentication.md#%EF%B8%8F-automatic-token-refresh).

---

## 🚀 Consumption Examples in React Components

:::warning
SDK functions do **not** throw on HTTP errors by default. They resolve to `{ data, error }`. TanStack Query only sees a failure if `queryFn` or `mutationFn` throws.
:::

There are two safe ways to call the API. The generated helpers are the shortest. The app's current components call the SDK functions directly.

### 1. Generated Query Options

The helpers in `src/client/@tanstack/react-query.gen.ts` are not hooks. They return options for `useQuery` and `useMutation`, and set `throwOnError: true` for you.

```typescript
import { useQuery } from "@tanstack/react-query";
import { readTodosApiV1TodosGetOptions } from "../client/@tanstack/react-query.gen";

const { data, isLoading, error } = useQuery(
  readTodosApiV1TodosGetOptions({ query: { skip: 0, limit: 10 } }),
);
// data?.data is the list of tasks; data?.count is the total
```

### 2. Generated Mutation Options

```typescript
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createTodoApiV1TodosPostMutation,
  readTodosApiV1TodosGetQueryKey,
} from "../client/@tanstack/react-query.gen";

const queryClient = useQueryClient();

const { mutate } = useMutation({
  ...createTodoApiV1TodosPostMutation(),
  // Refetch every cached task list
  onSuccess: () =>
    queryClient.invalidateQueries({
      queryKey: readTodosApiV1TodosGetQueryKey(),
    }),
});

mutate({ body: { title: "Write the docs" } });
```

### 3. Calling the SDK Directly

If you write your own `queryFn`, check `error` and throw it:

```typescript
import { useQuery } from "@tanstack/react-query";
import { readUsersApiV1UsersGet } from "../client/sdk.gen";

const { data, error } = useQuery({
  queryKey: ["users", 1, 10],
  queryFn: async () => {
    const response = await readUsersApiV1UsersGet({
      query: { page: 1, size: 10 },
    });
    if (response.error) throw response.error;
    return response.data;
  },
});
```

Outside TanStack Query, check `response.error` the same way, and use `extractApiError()` from `src/lib/error-handler.ts` to turn it into a message.

---

## 🛡️ CI/CD API Schema Integrity Check

The `.github/workflows/frontend.yml` workflow regenerates the client from the committed `openapi.json` and fails if anything in `src/client` changes.

- **It catches**: a changed `openapi.json` without a regenerated client, and hand edits that regeneration would overwrite.
- **It does not catch**: backend changes that haven't been copied into `openapi.json`. The workflow never contacts the backend.
