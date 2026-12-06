# StateSync Studio

**Tagline:** *Your workspace. Your progress. Anywhere.*

StateSync Studio is a cross-device workspace platform that captures, synchronizes, and restores operational working states across devices—built with a hybrid theme (light marketing experience, dark authenticated workspace).

## Architecture Overview (Phases 1–7)

```text
Client (Next.js App Router + React + TypeScript + Tailwind CSS)
  ├── Public: /, /login, /register, /forgot-password
  └── Protected Dark Console:
        ├── /dashboard                 -> Overview, live health, active sessions & devices
        ├── /dashboard/workspaces      -> Workspace CRUD & template gallery
        ├── /dashboard/workspaces/[id] -> Drag-and-drop dashboard builder (7 widgets)
        ├── /dashboard/devices         -> Real-time Socket.IO device registry
        ├── /dashboard/recovery        -> Interrupted session recovery & snapshot restore
        ├── /dashboard/history         -> Snapshots & sync operations audit log
        ├── /dashboard/conflicts       -> Side-by-side conflict diff & field-level merge
        └── /dashboard/settings        -> Profile, password & IndexedDB cache controls
        │
        ├── Zustand Store (Undo/Redo + UI coordinates + unsaved inputs)
        ├── State Capture Service (debounced local persistence + scroll/tab capture)
        ├── IndexedDB + Dexie (local state cache + offline operation queue)
        └── Service Worker + PWA (manifest.webmanifest + sw.js app-shell cache)
        │
        ▼ (REST with credentials: "include" + Socket.IO WebSockets)
Server (Node.js + Express + TypeScript + Mongoose + Socket.IO)
  ├── /api/health           -> API, DB & Socket.IO health
  ├── /api/auth/*           -> Register, login, logout, me, forgot/reset password, profile
  ├── /api/workspaces/*     -> CRUD, direct state save, snapshots, history, restore
  ├── /api/devices/*        -> Device registration & presence
  ├── /api/sync/*           -> Idempotent operation push & sequential offline replay
  ├── /api/recovery/*       -> Recoverable sessions & interrupted state flagging
  └── /api/conflicts/*      -> Conflict listing & keep_local / keep_server / field_merge
        │
        ▼
MongoDB Atlas (users, devices, workspaces, workspacestates, statehistories, syncoperations, conflictrecords)
```

## Local Development

### 1. Environment Variables
- `server/.env`:
  ```env
  PORT=5000
  NODE_ENV=development
  MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@cluster.mongodb.net/statesync_studio?retryWrites=true&w=majority
  JWT_SECRET=replace_with_a_long_random_secret_at_least_32_chars
  JWT_EXPIRES_IN=7d
  CLIENT_URL=http://localhost:3000
  ```
- `client/.env.local`:
  ```env
  NEXT_PUBLIC_API_URL=http://localhost:5000/api
  ```

### 2. Run Development Servers
```powershell
# Terminal 1 (Backend)
cd server
npm run dev

# Terminal 2 (Frontend)
cd client
npm run dev
```

### 3. Build & Integration Test Suite
```powershell
# Backend build + 11-scenario Atlas/Socket.IO integration suite
cd server
npm run build
npm test

# Frontend lint + production build
cd ../client
npm run lint
npm run build
```

## Production Deployment

### Option A: Cloud Split (Render + Vercel)
1. **Deploy Backend (`server/`) to Render** using [render.yaml](render.yaml):
   - Set `MONGODB_URI` (MongoDB Atlas), `CLIENT_URL` (your Vercel URL, e.g. `https://statesync.vercel.app`), `COOKIE_SAME_SITE=none`, and `NODE_ENV=production`.
   - Confirm `https://<your-render-service>/api/health` returns `"connected": true`.
2. **Deploy Frontend (`client/`) to Vercel**:
   - Root Directory: `client` (uses [client/vercel.json](client/vercel.json)).
   - Set environment variable `NEXT_PUBLIC_API_URL=https://<your-render-service>/api`.
   - Deploy with `cd client && vercel --prod`.

### Option B: Docker Compose (Single Host)
```bash
docker compose up --build -d
```

## Competition Demonstration Script
1. **Authentication & Hybrid Design**: Show the light landing page (`/`), register a user (`/register`), and transition into the dark workspace console (`/dashboard`).
2. **Interactive Builder**: Create an Analytics workspace, drag-and-drop widgets, edit chart series, enter a formula in the Calculator widget, and record a draft note in the Session Scratchpad.
3. **Cross-Device Socket.IO Sync**: Open the same workspace in a second browser window—edits, workflow stage changes, and device status update in real time.
4. **Offline Queue & Replay**: Toggle DevTools Network to *Offline*, modify widgets (indicator switches to *Offline Mode · N queued*), then restore *Online* to watch pending operations replay cleanly without duplicates.
5. **Conflict Resolution & Recovery**: Trigger concurrent edits on stale revisions to inspect side-by-side field merging (`/dashboard/conflicts`), then restore a previous checkpoint from Recovery Center (`/dashboard/recovery`).
