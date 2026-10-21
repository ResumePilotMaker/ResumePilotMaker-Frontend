# ResumePilot — frontend and desktop app

React + Vite renderer that runs both as a website and as an Electron desktop
app. The desktop app talks to the Express backend from the main process, keeps
the login token encrypted with the OS keychain (`safeStorage`), and exports
resumes as native A4 PDFs.

## Requirements

- Node.js 20+ and npm
- The backend from `../ResumePilotMaker-backend` running on `http://localhost:3000`
  (MySQL required; see that project's `.env.example`)

## Development

```bash
npm install
npm run dev          # web app on http://localhost:5173
npm run desktop:dev  # Electron window loading the Vite dev server
```

The backend's `CORS_ORIGIN` allow-list is `http://localhost:5173`. A second web
dev server on another port will load pages but every API call will be blocked by
CORS. The desktop app has no CORS dependency at all.

### Checks

```bash
npm run lint
npm run test:desktop   # node --test, runs the Electron main-process modules
npm run build          # web bundle -> dist/
npm run build:desktop  # desktop bundle -> dist-desktop/ (relative asset URLs)
```

## Running the desktop bundle without packaging

```bash
npm run build:desktop
RESUMEPILOT_USE_DIST=1 npx electron .        # PowerShell: $env:RESUMEPILOT_USE_DIST=1
```

`file://` uses hash routing, so the window address looks like
`.../dist-desktop/index.html#/editor/<id>`.

## Packaging (Windows)

```bash
npm run pack:win   # unpacked app -> release/win-unpacked/ResumePilot.exe
npm run dist:win   # NSIS installer -> release/ResumePilot-Setup-<version>.exe
```

Both scripts rebuild `dist-desktop` first. Packaging configuration lives in the
`build` field of `package.json`; the icon is generated once by `npm run icon`
into `build/icon.png` + `build/icon.ico` and then committed.

Notes:

- The installer is **not code-signed**, so Windows SmartScreen warns on first
  run. Signing needs a certificate and is configured with `win.certificateFile` /
  `CSC_LINK` — never commit a certificate.
- No update feed is configured (`latest.yml` is produced but nothing publishes
  it). Auto-update requires `electron-updater` plus a publish provider.
- `electronDist` points at the Electron binary already installed by npm, which
  avoids a second download and keeps the packaged runtime identical to the one
  used in development.

## Choosing the backend for a packaged app

The API URL is resolved once at startup, first match wins:

1. `RESUMEPILOT_API_URL` environment variable
2. `%APPDATA%\ResumePilot\config.json` → `{ "apiUrl": "https://api.example.com" }`
3. `http://localhost:3000`

Plain `http` is accepted only for loopback addresses; every remote endpoint must
be `https`. An unreadable or malformed `config.json` shows a native error dialog
and the app exits instead of silently falling back.

The same folder holds `session.bin` (the encrypted login token). Delete it — or
use Logout — to sign out.

## Desktop architecture in one paragraph

The renderer has no Node access (`nodeIntegration: false`, `sandbox: true`).
`electron/preload.cjs` exposes a fixed set of sender-checked IPC methods, and
`electron/main.js` owns the API URL, the token, the file system and the hidden
window used for PDF export. The renderer picks between axios (web) and the
bridge (desktop) in `src/services/platform.js`; components never branch on the
platform themselves. Security-relevant helpers are unit-tested without Electron:
`urlPolicy.js`, `apiClient.js`, `appConfig.js`, `authStore.js`, `authService.js`,
`dataService.js`, `pdfService.js`.
