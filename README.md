# ResolveIT — Complaint Management Portal

A full-stack complaint management platform for universities. Students, faculty, and staff can submit complaints, which are automatically routed to the relevant department. Department officers and administrators manage, track, and resolve them.

## Tech stack

- Frontend: React 19 + Vite + React Router
- Backend: Node.js + Express
- Database: SQLite (via better-sqlite3), stored at `server/data/resolveit.db`
- Auth: JWT (bcrypt password hashing)

## Getting started

### Prerequisites

- Node.js 18+ and npm

### Install

```bash
npm install
cd server && npm install && cd ..
```

### Configure (optional)

Copy `server/.env.example` to `server/.env` and adjust secrets. The app runs with safe defaults for local development.

### Run in development

Start the backend (port 3001):

```bash
npm run dev:server
```

Start the frontend (port 5173):

```bash
npm run dev
```

Open http://localhost:5173

### Seed data

On first run the backend seeds departments and demo accounts automatically. Demo credentials (development only):

- Admin: `admin@resolveit.local` / `Admin@123`
- Authority (per department): `it@resolveit.local`, `facilities@resolveit.local`, … / `Authority@123`
- User: `user@resolveit.local` / `User@123`

### Production build

```bash
npm run build
npm run dev:server   # serves built frontend from /dist if present
```

### Reset data

Stop the server, delete `server/data/resolveit.db` (and `-wal`/`-shm`), then restart. Uploads live in `uploads/`.

## Features

- Role-based auth (user, authority, admin) with protected routes
- Complaint submission with auto-routing by category
- Status lifecycle with history and remarks
- In-app notifications
- Dashboards with real database-backed stats and charts
- Search, filtering, pagination (via query params), CSV export
- File attachments (max 5MB, restricted types) served via authenticated route
- Audit logs
- Feedback & rating after resolution
- Rejected status; escalate overdue complaints
- Admin: date-range filter, DB backup download, data-retention purge
- Help & documentation page

## Deployment

### Firebase Hosting (frontend only)
The frontend builds to `dist/`. `firebase.json` is configured for SPA hosting.

```powershell
npm install -g firebase-tools
firebase login
npm run build
firebase deploy --only hosting
```

The backend must run somewhere with a persistent database. Firebase Hosting alone cannot host the Node/SQLite backend.

### Cloud Run (full stack, recommended)
The included `Dockerfile` builds the frontend and runs the backend.

```powershell
gcloud run deploy resolveit --source . --port 8080 --allow-unauthenticated
```

### Migrating to Firestore (optional)
The backend currently uses SQLite for simplicity and local development. Moving to Firebase Firestore requires rewriting `server/routes/*` and `server/db.js` to use the Firebase Admin SDK (see `server/firebase.js` pattern). This is a non-trivial migration; keep SQLite for local dev and deploy via Cloud Run unless you specifically need Firestore.

## Environment variables

See `server/.env.example`. Email notifications are not configured by default; the app clearly marks them as not configured. In-app notifications are fully implemented.