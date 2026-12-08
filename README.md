# Alpha Intern — Learn. Build. Get Hired.

A modern, responsive coding and engineering education platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Zustand**, and **Monaco Editor**.

## Tech Stack

- **Framework:** Next.js (App Router)
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS v4 + custom design tokens (Dark & Light mode)
- **State:** Zustand with `localStorage` persistence
- **Forms & Validation:** React Hook Form + Zod
- **Code Editor:** `@monaco-editor/react` (dynamically imported)
- **Icons:** Lucide React

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

### Scripts

- `npm run dev` — Start development server
- `npm run build` — Create production build
- `npm run start` — Start production server on `0.0.0.0` (respects `PORT`)
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run TypeScript compiler check

## Environment Variables

```env
NEXT_PUBLIC_APP_NAME="Alpha Intern"
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_USE_MOCK_API=true
```

Set `NEXT_PUBLIC_USE_MOCK_API=false` when connecting to a live FastAPI backend.

## Render Deployment (Node.js Web Service)

1. Push this repository to GitHub/GitLab.
2. Create a new **Blueprint** or **Web Service** on Render pointing to the repo (`render.yaml` is included).
3. Render will run `npm ci && npm run build` and start with `npm run start`.
4. `next start --hostname 0.0.0.0` automatically binds to Render's `PORT` environment variable.
