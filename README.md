# ResumePilot frontend and desktop app

ResumePilot is a React 19 + Vite web frontend with an Electron desktop shell. The desktop shell keeps the renderer sandboxed, routes API requests through Electron's main process, stores its login token using the operating system's secure storage, and exports resumes to PDF.

## Requirements

- Windows 10/11 (for the documented installer workflow)
- Node.js 22.12+ LTS (or Node.js 20.19+) and npm
- A running ResumePilot backend; see [the backend setup guide](../ResumePilotMaker-backend/README.md)

For complete setup—including MySQL and first-time database setup—see [SETUP_FOR_FRIEND.md](SETUP_FOR_FRIEND.md).

## Run locally

Install dependencies once:

```powershell
npm ci
```

Start the frontend and desktop in separate terminals. The backend must also be running at `http://localhost:3000`.

Terminal 1 (web):

```powershell
npm run dev
```

Open `http://localhost:5173` in your browser.

Terminal 2 (Electron):

```powershell
npm run desktop:dev
```

Vite's default port (`5173`) is allowed by the backend's `CORS_ORIGIN`. If Vite chooses another port, web API requests will fail CORS checks unless the backend allow-list is updated. Electron requests are sent from the main process and do not rely on browser CORS.

## Verify and build

```powershell
npm run lint
npm run test:desktop
npm run build          # Web bundle in dist/
npm run build:desktop  # Desktop renderer in dist-desktop/
```

To run the built desktop renderer without creating an installer:

```powershell
npm run build:desktop
$env:RESUMEPILOT_USE_DIST = "1"
npx electron .
Remove-Item Env:RESUMEPILOT_USE_DIST
```

## Build a Windows installer

```powershell
npm run pack:win  # Unpacked app: release/win-unpacked/ResumePilot.exe
npm run dist:win  # NSIS installer: release/ResumePilot-Setup-<version>.exe
```

The installer includes the frontend and Electron, but **not the API server or MySQL**. The backend must be running and reachable separately. By default the desktop app calls `http://localhost:3000`; to use a hosted server, configure an HTTPS API URL as described below.

The installer is unsigned, so Windows SmartScreen may show a warning. No auto-update publishing service is configured. Do not commit code-signing certificates or credentials.

## Configure the desktop API

At startup the app selects the first configured URL:

1. `RESUMEPILOT_API_URL` environment variable
2. `%APPDATA%\ResumePilot\config.json`, for example:

   ```json
   { "apiUrl": "https://api.example.com" }
   ```

3. `http://localhost:3000` (development/default)

Remote URLs must use HTTPS; plain HTTP is allowed only for loopback addresses. The backend must be deployed and reachable independently for a hosted configuration. The same `%APPDATA%\ResumePilot` folder contains `session.bin`, the encrypted login session; use Logout or remove that file to sign out.

## Architecture

The Electron renderer has no Node.js access (`nodeIntegration: false`, sandbox enabled). `electron/preload.cjs` exposes a narrow, sender-checked IPC bridge; `electron/main.js` owns API calls, secure token storage and PDF export. `src/services/platform.js` selects the bridge in Electron and Axios in the browser, so UI components do not need platform-specific code. File-based desktop builds use hash routing; the website uses browser routing.
