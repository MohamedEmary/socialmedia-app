# Yap

Yap is a social media web application built with Next.js, React, Redux Toolkit, shadcn/ui, and Tailwind CSS.

## Features

- Sign up, log in, and log out with a token stored in `localStorage`
- Demo Login button on `/login` for quick access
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

The app calls the public API at `https://linked-posts.routemisr.com`. No local backend or environment variables are required.

## Project structure

- `src/app`: routes (`/`, `/login`, `/signup`, `/profile`, `/post/[id]`), layout, global styles, fonts, and shared TypeScript types
- `src/assets`: static assets such as the logo image
- `src/components`: app components and `src/components/ui` shadcn/ui primitives
- `src/hooks`: custom hooks (`use-toast.ts`)
- `src/lib`: Redux store and slices (`src/lib/Redux`), class and routing helpers (`utils.ts`), and `withAuth.tsx`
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
