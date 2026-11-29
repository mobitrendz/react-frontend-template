---
id: getting-started
title: Getting Started
sidebar_label: Getting Started
---

Follow this guide to set up, configure, and launch the frontend environment on your local development machine.

---

## Prerequisites

1.  **Node.js**: the version in `.nvmrc` (`22.14.0`). Version managers such as `nvm` read this file; npm does not enforce it.
2.  **npm**: v10 or later.
3.  **pre-commit**: needed only for the Git hooks. It requires Python; CI uses 3.12.
4.  **Running backend**: the FastAPI backend (by default at `http://localhost:8000`).

---

## Quick Start

Clone the repository, then run these from the project root.

### 1. Install Dependencies

```bash
npm install
```

### 2. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### 3. Set Up Git Hooks (Optional but Recommended)

Install [pre-commit](https://pre-commit.com/), then enable the hooks for this repository:

```bash
pipx install pre-commit   # or: uv tool install pre-commit
pre-commit install
```

:::note
The generated API client is committed, so there is no generation step during setup. See [Updating After a Backend Change](api.md#-updating-after-a-backend-change).
:::

---

## ⚙️ Environment Configuration

[src/env.ts](https://github.com/mobitrendz/react-frontend-template/blob/develop/src/env.ts) validates the variables below with Zod when the app loads. Missing values use the defaults. An invalid value throws an error and the app does not render.

### Setting up the Environment

Copy the example template file to create your active environment variable file:

```bash
cp .env.example .env
```

### Configuration Parameters

| Variable Name  | Required | Default Value           | Description                                                                                       |
| :------------- | :------- | :---------------------- | :------------------------------------------------------------------------------------------------ |
| `VITE_API_URL` | No       | `http://localhost:8000` | Base URL of the FastAPI backend.                                                                  |
| `VITE_ENV`     | No       | `development`           | `development`, `production` or `test`. It is validated, but nothing else in the app reads it yet. |

Vite builds these values into the bundle, so set them **before** building. They are visible to anyone using the app: never put secrets in them.

---

## 🛠️ Main Commands

- **`npm run dev`**: Starts the Vite development server.
- **`npm run build`**: Type-checks, then builds static files into `dist/`.
- **`npm run preview`**: Serves the built files locally.
- **`npm run generate-client`**: Regenerates `src/client/` from the OpenAPI schema.
- **`npm test`**: Runs Vitest in watch mode.
- **`npm run test:run`**: Runs the tests once and enforces coverage thresholds.
- **`npm run test:coverage`**: Runs the tests once and writes a coverage report to `coverage/`.
- **`npm run type-check`**: Runs the TypeScript compiler without emitting files.
- **`npm run lint`**: Runs ESLint.
- **`npm run format`** / **`npm run format:check`**: Formats, or checks, files in `src/` with Prettier.
- **`npm run docs:dev`** / **`npm run docs:build`**: Runs or builds this documentation site.

---

## 🚢 Deploying the App

`npm run build` produces a static single-page app in `dist/`.

- Set `VITE_API_URL` to your backend's public URL when building.
- Configure the host to serve `index.html` for unknown paths, so that links such as `/reset-password` work.
- In the backend template, set `FRONTEND_HOST` to the deployed app's URL. It is used in password reset links and is always an allowed CORS origin. Add any other origins to `BACKEND_CORS_ORIGINS`.

### AWS (S3 + CloudFront)

The backend template's Terraform (`infra/aws`) creates a private S3 bucket and one CloudFront distribution that serves both this app and the API (`/api/*`), so the browser uses a single origin. A CloudFront Function rewrites paths without a file extension to `/index.html`.

`.github/workflows/deploy-aws.yml` builds the app and uploads it on every `v*.*.*` tag. It deploys only from a version tag on a commit in `master`: a manual run (for example, to roll back) must select such a tag, not a branch. Create a GitHub environment named `production` with these variables (Terraform prints them as outputs):

| Variable                         | Value                                                                                            |
| :------------------------------- | :----------------------------------------------------------------------------------------------- |
| `PUBLIC_URL`                     | The CloudFront URL, for example `https://d1234abcd.cloudfront.net`. Also used as `VITE_API_URL`. |
| `AWS_REGION`                     | The region used by Terraform.                                                                    |
| `AWS_DEPLOY_ROLE_ARN`            | `deploy_role_frontend_arn`                                                                       |
| `AWS_FRONTEND_BUCKET`            | `frontend_bucket`                                                                                |
| `AWS_CLOUDFRONT_DISTRIBUTION_ID` | `cloudfront_distribution_id`                                                                     |

Hashed files in `assets/` are cached for a year. Every other file is revalidated on each request, so a new deploy shows up immediately.

This is separate from the documentation site, which [GitHub Actions deploys](testing.md#️-github-actions) to GitHub Pages.
