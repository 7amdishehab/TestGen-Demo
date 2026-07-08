# TestGen Demo

TestGen Demo is a production-style frontend simulation for an AI-powered test case generation platform. It is built with React, TypeScript, Vite, and Tailwind CSS, and is designed to look and behave like a real product without requiring a live backend.

The application includes landing pages, authentication flows, project management, requirement capture, simulated AI generation, export screens, and dashboard views. All of the data flow is handled locally in the browser so the app can be used, tested, and deployed as a standalone frontend demo.

## What This Project Does

TestGen Demo helps QA teams and product teams turn plain-language requirements into structured test cases.

It simulates the full workflow:

- capture a project and its requirements,
- validate requirement input,
- generate realistic test cases from the selected requirement,
- preview generated test cases with metadata, steps, and expected results,
- export the generated output,
- review dashboard summaries and recent activity,
- manage a demo account and auth flow entirely in the browser.

## Demo-Only Architecture

This repository no longer depends on a real backend service for its core user experience.

Instead, the app uses a local simulation layer in [src/lib/demoBackend.ts](src/lib/demoBackend.ts) that:

- persists demo state in `localStorage`,
- simulates sign-in, sign-up, verify-email, forgot-password, and reset-password flows,
- simulates projects, requirements, test case generation, dashboard summaries, and exports,
- returns realistic delays and status messages so the UI feels like a real SaaS product,
- keeps the app usable after refresh without needing server infrastructure.

The API compatibility layer in [src/lib/apiClient.ts](src/lib/apiClient.ts) simply re-exports the local demo backend so the rest of the app can keep using the same API shape.

## Features

### Public Marketing Site

- Landing page with hero, CTA, feature highlights, workflow sections, and trust blocks.
- How It Works page that explains the generation pipeline step by step.
- Animated and responsive visual presentation.

### Authentication

- Sign In page with demo credentials, remember-me support, and verification handling.
- Sign Up page with client-side validation.
- Forgot Password and Reset Password recovery flows.
- Verify Email flow for accounts that need confirmation.

### App Experience

- Dashboard with simulated analytics, activity, and generation summaries.
- Projects screen to create, edit, search, and open projects.
- Upload Requirements screen to capture requirements and generate test cases.
- Export screen to simulate PDF, Excel, and Word-style output.
- Settings and profile screens for user preferences and account details.

### Generated Test Cases

Generated test cases include richer metadata such as:

- test case ID,
- type,
- priority,
- severity,
- category,
- module,
- test type,
- status,
- preconditions,
- ordered test steps,
- expected result.

## Demo Credentials

Use the seeded demo account below for quick sign-in:

- Email: `hamdi@testgen.ai`
- Password: `Testgen123!`

If the app is opened on a fresh browser profile, the demo state is seeded automatically.
If local browser storage already contains old demo data, the app repairs the seed state on load so sign-in keeps working consistently.

## Tech Stack

- React 19
- TypeScript
- Vite 8
- React Router DOM 7
- Tailwind CSS 4
- Framer Motion
- `@lottiefiles/dotlottie-react`
- `react-icons`
- ESLint
- Prettier

## Project Structure

```text
src/
  app/
  assets/
  components/
  constants/
  context/
  features/
    app/
    auth/
    landing/
  hooks/
  layouts/
  lib/
  pages/
  router/
  services/
  types/
  utils/
```

### Important Files

- [src/main.tsx](src/main.tsx) bootstraps React and wraps the app in routing and auth providers.
- [src/router/AppRouter.tsx](src/router/AppRouter.tsx) defines public, auth, and app routes.
- [src/lib/demoBackend.ts](src/lib/demoBackend.ts) contains the local simulation backend.
- [src/context/AuthContext.tsx](src/context/AuthContext.tsx) stores the current auth user in local state and `localStorage`.
- [src/services/storage.ts](src/services/storage.ts) provides safe storage helpers.
- [src/constants/routes.ts](src/constants/routes.ts) centralizes route paths.
- [src/constants/storageKeys.ts](src/constants/storageKeys.ts) centralizes browser storage keys.

## Routes

### Public Routes

- `/`
- `/how-it-works`

### Authentication Routes

- `/sign-in`
- `/sign-up`
- `/verify-email`
- `/forgot-password`
- `/reset-password`

### App Routes

- `/dashboard`
- `/projects`
- `/upload-requirements`
- `/export`
- `/user-profile`
- `/settings` redirects to `/user-profile`

## Getting Started

### Prerequisites

- Node.js 18 or newer
- npm

### Install Dependencies

```bash
npm install
```

### Start the Dev Server

```bash
npm run dev
```

Vite will print the local URL in the terminal.
Open it in your browser and use the demo account above to sign in.

### Production Build

```bash
npm run build
```

### Preview the Production Build Locally

```bash
npm run preview
```

### Code Quality Checks

```bash
npm run lint
npm run typecheck
```

## Behavior Notes

- The app is a single-page application and relies on client-side routing.
- Browser storage is used for auth persistence and demo backend state.
- Input validation happens both in the UI and again inside the simulation layer.
- The app is designed to work without environment variables for the current frontend demo flow.
- The auth token key and demo state key are stored in browser storage and are kept compatible across reloads.

## Deployment on Vercel

This project is ready for Vercel deployment as a static Vite SPA.

### Build Settings

- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`

### SPA Routing

The repository includes [vercel.json](vercel.json) to make client-side routing work on refresh and deep links.
It rewrites all routes back to `index.html` after filesystem checks.

### Deployment Checklist

- Run `npm run build` locally.
- Confirm `dist/` is generated successfully.
- Push the branch to your Git remote.
- Import the repository into Vercel.
- Keep the default build command and output directory unless you change the Vite setup.

## Design System Notes

The UI uses a dark, polished product aesthetic with custom tokens defined in [src/index.css](src/index.css).
The design relies on reusable cards, clear borders, expressive typography, and selective motion to keep the experience feeling like a real SaaS product instead of a placeholder demo.

## Contributing / Extending

If you want to extend the demo later, the cleanest places to start are:

- [src/lib/demoBackend.ts](src/lib/demoBackend.ts) for changing simulated data or behavior,
- [src/features/landing](src/features/landing) for the public website and generation UX,
- [src/features/auth](src/features/auth) for login and onboarding flows,
- [src/features/app](src/features/app) for dashboard, export, and settings work.

## Status

The project currently runs as a backend-free frontend demo and is suitable for local development and Vercel deployment.
