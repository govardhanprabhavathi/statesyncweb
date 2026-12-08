# StateSync Studio

**Your workspace. Your progress. Anywhere.**

StateSync Studio is a full-stack, offline-first cross-device workspace platform that captures, synchronizes, and restores operational working states across devices—preserving drag-and-drop dashboard layouts, active tabs, scroll offsets, draft inputs, and live telemetry in real time.

- **Production Frontend (Vercel):** [statesync-studio.vercel.app](https://statesync-studio.vercel.app)
- **Production API (Render):** [statesyncweb.onrender.com/api/health](https://statesyncweb.onrender.com/api/health)

---

## Core Capabilities

- **Continuous State Capture (`280ms` / `750ms` Pipeline):** Local edits persist to IndexedDB via Dexie after a `280ms` debounce (plus immediate checkpointing on `pagehide`), then queue with idempotent operation IDs at `750ms` for MongoDB persistence over REST and live broadcast over Socket.IO.
- **Interactive Dashboard Builder:** Drag-and-drop multi-column grid powered by `@dnd-kit` supporting **7 widget types** (`notes`, `bar` / `line` / `pie` charts via Recharts, editable `table`, formula `calculator`, and task `checklist`), complete with undo/redo history and a live session scratchpad.
- **Offline Queue & Idempotent Replay:** Continues working offline using IndexedDB (`workspaceStates` and `syncQueue`) and replays queued mutations sequentially when connectivity returns without duplicates.
- **Side-by-Side Conflict Resolution:** Detects revision divergence across concurrent devices and supports `keep_local`, `keep_server`, and field-level merges (`/dashboard/conflicts`).
- **Recovery Center & Audit History:** Reconstruct interrupted sessions (`/dashboard/recovery`), inspect snapshots and sync operations (`/dashboard/history`), and manage live connected browser sessions (`/dashboard/devices`).
- **Obsidian UI, Interactive Shaders & Responsive Skeletons:** Unified dark obsidian design system with editorial serif typography (`Instrument Serif`, `Newsreader`), `Geist` / `Geist Mono`, custom WebGL stipple/wave shaders (`GrainyShimmerShape`, `FireButton`), rolling canvas wave buttons (`HoldButton`), uneven wavy metallic shimmer capability cards (`MetallicShimmerLayers`), full-width `320px+` mobile responsiveness with single-line buttons, and animated shimmer skeletons across every Next.js route (`loading.tsx`, `Suspense`, auth guards, and data views).

---

## Architecture Overview

```text
Client (Next.js 16.5 App Router · React 19 · TypeScript · Tailwind CSS 4)
  ├── Public & Auth Routes (with loading.tsx + AuthPageSkeleton):
  │     ├── /                          -> Editorial landing showcase + interactive Live Session Console
  │     ├── /login                     -> HttpOnly cookie sign-in
  │     ├── /register                  -> Account registration & password policy checks
  │     └── /forgot-password           -> Password reset token flow
  └── Protected Workspace Console (/dashboard/* via ProtectedRoute + AuthenticatedShell):
        ├── /dashboard                 -> Overview KPIs, active session, connected devices & snapshots
        ├── /dashboard/workspaces      -> Workspace directory, templates & search (with ambient WebGL canvas)
        ├── /dashboard/workspaces/[id] -> Drag-and-drop 7-widget builder, preview, state JSON & snapshots
        ├── /dashboard/devices         -> Socket.IO registered devices & presence
        ├── /dashboard/recovery        -> Interrupted session diagnostics & snapshot restore
        ├── /dashboard/history         -> Snapshots & sync operations audit log
        ├── /dashboard/conflicts       -> Side-by-side revision diff & field-level merge
        └── /dashboard/settings        -> Profile, password & IndexedDB cache controls
        │
        ├── Zustand Store (Undo/Redo stack, active tabs, scroll offsets & unsaved drafts)
        ├── State Capture Service (280ms Dexie local persistence + 750ms queued sync)
        ├── IndexedDB + Dexie (local state cache + offline operation queue)
        └── Service Worker + PWA (manifest.webmanifest + sw.js app-shell cache)
        │
        ▼ (REST with credentials: "include" + Socket.IO WebSockets)
Server (Node.js · Express 5 · TypeScript · Mongoose 9 · Socket.IO 4)
  ├── /api/health           -> API, MongoDB & Socket.IO status
  ├── /api/auth/*           -> Register, login, logout, session check, forgot/reset password, profile
  ├── /api/workspaces/*     -> Workspace CRUD, state save, snapshots, history & restore
  ├── /api/devices/*        -> Device registration, telemetry & cleanup
  ├── /api/sync/*           -> Idempotent operation push & sequential offline replay
  ├── /api/recovery/*       -> Recoverable sessions & interrupted session tracking
  └── /api/conflicts/*      -> Conflict listing & resolution strategies
        │
        ▼
MongoDB Atlas (users, devices, workspaces, workspacestates, statehistories, syncoperations, conflictrecords)
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js `16.5.0` (App Router, Turbopack), React `19.3`, TypeScript, Tailwind CSS `4`, Zustand, Dexie (IndexedDB), `@dnd-kit`, Recharts, Socket.IO Client, React Hook Form + Zod, Lucide React |
| **Backend** | Node.js, Express `5`, TypeScript, Mongoose `9`, Socket.IO, JSON Web Tokens (`jsonwebtoken` HttpOnly cookies), `bcryptjs`, Zod, Helmet, `express-rate-limit` |
| **Database & Infra** | MongoDB Atlas, Vercel (`client`), Render (`server`), Docker Compose |

---

## Local Development

### 1. Environment Variables
Create `server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@cluster.mongodb.net/statesync_studio?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret_at_least_32_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000
```

Create `client/.env.local` (see [client/.env.example](client/.env.example)):
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### 2. Run Development Servers
```powershell
# Terminal 1 (Backend API)
cd server
npm install
npm run dev

# Terminal 2 (Frontend Web App)
cd client
npm install --legacy-peer-deps
npm run dev
```

### 3. Lint, Build & Integration Tests
```powershell
# Backend TypeScript build + Atlas/Socket.IO integration suite
cd server
npm run build
npm test

# Frontend ESLint + production build
cd ../client
npm run lint
npm run build
```

---

## Production Deployment

### Option A: Cloud Split (Render + Vercel)
1. **Deploy Backend (`server/`) to Render** via [render.yaml](render.yaml):
   - Set `MONGODB_URI`, `CLIENT_URL=https://statesync-studio.vercel.app`, `COOKIE_SAME_SITE=none`, `NODE_ENV=production`, and `JWT_SECRET`.
   - Confirm `/api/health` returns `"connected": true`.
2. **Deploy Frontend (`client/`) to Vercel** using [client/vercel.json](client/vercel.json):
   - Root Directory: `client` (install command uses `npm install --legacy-peer-deps`).
   - Set `NEXT_PUBLIC_API_URL=https://statesyncweb.onrender.com/api`.
   - Deploy from `client/`:
     ```powershell
     cd client
     vercel --prod
     ```

### Option B: Docker Compose (Single Host)
```bash
docker compose up --build -d
```

---

## Demonstration Walkthrough
1. **Landing & Live Controls (`/`):** Explore the hero **Live Session Console** (`Desktop` / `Offline` / `Laptop` switcher, checkpoint scrubber, and rolling-wave **Hold to save** control) synced live with the workspace preview below.
2. **Auth & Workspace Console (`/register`, `/dashboard`):** Create an account or sign in to enter the authenticated workspace overview, device telemetry, and **My workspaces** directory.
3. **Interactive Builder (`/dashboard/workspaces/[id]`):** Create a workspace, reorder/resize widgets via drag-and-drop, edit chart series or table cells, run expressions in the Calculator widget, and preserve unsaved notes in the Session Scratchpad.
4. **Real-Time Socket.IO Sync:** Open the same workspace in a second browser window—layout changes, workflow stage transitions, and online presence synchronize instantaneously.
5. **Offline Queue, Conflicts & Recovery:** Toggle browser DevTools to *Offline*, make edits (queued in IndexedDB), reconnect to observe automatic replay, or test side-by-side field merging (`/dashboard/conflicts`) and snapshot restoration (`/dashboard/recovery`).
