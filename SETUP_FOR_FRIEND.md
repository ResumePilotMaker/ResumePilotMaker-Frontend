# Friend setup guide (Windows)

This project has two separate repositories. The frontend/Electron app does not bundle the backend or database, so run all three parts locally: MySQL, backend, and frontend (web or desktop).

## 1. Install prerequisites

Install Git, Node.js 22.12+ LTS (or 20.19+) with npm, and MySQL Server 8.0+. During MySQL installation, remember the local `root` password. Open PowerShell or Windows Terminal.

## 2. Clone both branches

```powershell
mkdir ResumePilotMaker
cd ResumePilotMaker
git clone --branch mosh-backend https://github.com/ResumePilotMaker/ResumePilotMaker-backend.git
git clone --branch mosh-frontend https://github.com/ResumePilotMaker/ResumePilotMaker-Frontend.git
```

If the project owner gives you different branch names or repository URLs, use those instead. Do not copy another developer's `.env`; each developer must use their own local credentials.

## 3. Configure and initialize the backend

In a new PowerShell terminal:

```powershell
cd path\to\ResumePilotMaker\ResumePilotMaker-backend
npm ci
Copy-Item .env.example .env
notepad .env
```

In `.env`, set a private random `JWT_SECRET` (at least 32 random characters) and choose a local `DB_PASSWORD`. Keep `DB_NAME=resume_builder`, `DB_HOST=127.0.0.1`, and `DB_PORT=3306` unless your MySQL configuration differs. `CORS_ORIGIN=http://localhost:5173` is needed for browser development. Never commit `.env` or share its secrets.

Make sure the MySQL service is running, then create the database and least-privilege application account. The script will prompt for the MySQL root password; it does not save it:

```powershell
npm run db:setup
npm run seed
npm run dev
```

Leave this terminal running. You should see the MySQL connection and server URL (`http://localhost:3000`). The server applies schema migrations when it starts. If setup fails, check that MySQL is running, the root password is correct, and the `DB_*` values in `.env` match the setup script. The optional `npm run verify` performs API checks that create/clean test data; only run it against a disposable local database.

## 4. Run the web frontend

In a second terminal:

```powershell
cd path\to\ResumePilotMaker\ResumePilotMaker-Frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. Register a local account and sign in. Keep the backend terminal open. If the API is unreachable, confirm the backend is on port 3000; if the browser reports CORS, confirm the frontend is on port 5173 and backend `CORS_ORIGIN` matches it.

## 5. Run the Electron desktop app (optional)

With the backend still running, use a third terminal:

```powershell
cd path\to\ResumePilotMaker\ResumePilotMaker-Frontend
npm run desktop:dev
```

The Electron window uses the same local backend by default. To build an installer instead, run `npm run dist:win`; the installer is written under `release/`. The installer contains the desktop client only—not MySQL or the backend. On another computer, the backend must be installed and running there, or deployed to a publicly reachable HTTPS endpoint and configured in `%APPDATA%\ResumePilot\config.json`:

```json
{ "apiUrl": "https://your-api.example.com" }
```

Never use a remote plain-HTTP endpoint. Do not distribute a local installer's config file containing private credentials.

## Common commands

| Project | Command | Purpose |
| --- | --- | --- |
| Backend | `npm run dev` | Run API with auto-restart |
| Backend | `npm run db:setup` | Create local DB and app DB user (first setup) |
| Backend | `npm run seed` | Add starter resume templates |
| Frontend | `npm run dev` | Run web app |
| Frontend | `npm run desktop:dev` | Run Electron development app |
| Frontend | `npm run lint` | Check frontend code style/errors |
| Frontend | `npm run test:desktop` | Run desktop module tests |
| Frontend | `npm run dist:win` | Build Windows installer |

Do not commit `node_modules`, `dist`, installer output, or `.env`. Install dependencies from each repository's lockfile with `npm ci`.
