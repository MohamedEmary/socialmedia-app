# Yap

Yap is a social media web application built with Next.js, React, Redux Toolkit, shadcn/ui, and Tailwind CSS.

## Features

- Sign up, log in, and log out with a token stored in `localStorage`
- Optional Demo Login button backed by `/api/demo-login`
- Create, edit, and delete posts with optional image uploads
- Create, edit, and delete comments
- View a single post page with all comments
- Upload a profile photo on `/profile`
- Light, dark, and system theme toggle

## Stack

- Next.js (App Router) and React with React Compiler and TypeScript
- Redux Toolkit and React Redux for auth and post state
- Formik and Yup for form handling and validation
- Axios for HTTP requests
- shadcn/ui, Radix UI, Lucide React, and Tailwind CSS v4 for the interface

## Backend API

The app calls `NEXT_PUBLIC_API_URL` (default `https://linked-posts.routemisr.com`). Copy `.env.example` to `.env.local` if you want to override the API URL or configure server-side demo login (`DEMO_LOGIN_EMAIL` and `DEMO_LOGIN_PASSWORD`). Without those two variables, `POST /api/demo-login` returns HTTP 503.

## Project structure

- `src/app`: routes (`/`, `/login`, `/signup`, `/profile`, `/post/[id]`), `/api/demo-login`, Server Component layout, global styles, fonts, and shared TypeScript types
- `src/assets`: static assets such as the logo image
- `src/components`: app components, `providers.tsx`, and `src/components/ui` shadcn/ui primitives
- `src/hooks`: custom hooks (`use-auth-guard.ts`, `use-toast.ts`)
- `src/lib`: shared Axios client (`api.ts`), Redux store and slices (`src/lib/Redux`), and class/routing helpers (`utils.ts`)
- `src/types`: ambient Next.js type references for clean typechecking

## Prerequisites

- Node.js 22 or newer (CI runs Node 24)
- pnpm 12 (`packageManager` is pinned to `pnpm@12.31.0`)

## Local development

1. Clone the repository:

```bash
git clone https://github.com/MohamedEmary/socialmedia-app.git
cd socialmedia-app
```

2. Install dependencies:

```bash
pnpm install
```

3. Start the development server:

```bash
pnpm dev
```

4. Open `http://localhost:3000`.

## Scripts

- `pnpm dev`: start the Next.js development server
- `pnpm build`: build the production bundle
- `pnpm start`: run the production build locally
- `pnpm lint`: run Oxlint with type-aware checks
- `pnpm typecheck`: run `tsc --noEmit`
- `pnpm format`: format files with Oxfmt
- `pnpm format:check`: check formatting with Oxfmt
- `pnpm test`: run Vitest tests
- `pnpm test:watch`: run Vitest in watch mode
- `pnpm test:coverage`: run Vitest with v8 coverage
