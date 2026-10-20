import { app, BrowserWindow, ipcMain, shell } from "electron";
import path from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Milestones 1-2: secure shell plus a narrow preload bridge.
 *
 * This window intentionally loads a local placeholder page, not the Vite app.
 * The renderer surface is kept as small as possible:
 *   - one explicit IPC channel (`app:get-info`), sender-checked
 *   - no Node.js in the renderer
 *   - one BrowserWindow, local file only, no navigation
 *
 * Electron is ESM here (package.json sets "type": "module"). A sandboxed
 * *preload* cannot be ESM, so the bridge lives in a separate .cjs file.
 */

// Electron's default app name is the package name ("frontend"), which would
// show up in the window title and later in OS-level menus and install paths.
app.setName("ResumePilot");

const isDevelopment = !app.isPackaged;

const SHELL_PAGE = path.join(import.meta.dirname, "shell.html");
const PRELOAD_SCRIPT = path.join(import.meta.dirname, "preload.cjs");
// loadFile() produces exactly this URL, so it doubles as the allow-list entry
// for "which frame may call the bridge". Milestones 3-4 will add the dev server
// origin and the packaged app protocol to this list.
const SHELL_URL = pathToFileURL(SHELL_PAGE).href;

/**
 * IPC sender check.
 *
 * Any frame can send a message; only our own top-level document may reach a
 * handler. Without this, a compromised or injected subframe would inherit the
 * bridge's privileges.
 */
const isTrustedFrame = (event) => {
  const frameUrl = event.senderFrame?.url;
  return Boolean(frameUrl) && frameUrl === SHELL_URL;
};

/**
 * Every privileged channel is registered here, once, with an explicit name.
 * There is deliberately no generic `invoke(channel)` handler: adding a
 * capability must be a code change that a reviewer can see.
 */
const registerIpcHandlers = () => {
  ipcMain.handle("app:get-info", (event) => {
    if (!isTrustedFrame(event)) {
      throw new Error("Blocked IPC call from an untrusted frame");
    }

    // Sanitised on purpose: no __dirname, no user paths, no environment.
    return {
      name: app.getName(),
      version: app.getVersion(),
      isPackaged: app.isPackaged,
      platform: process.platform,
      versions: {
        electron: process.versions.electron,
        chrome: process.versions.chrome,
        node: process.versions.node,
      },
    };
  });
};

const createMainWindow = () => {
  const window = new BrowserWindow({
    width: 1100,
    height: 760,
    minWidth: 900,
    minHeight: 600,
    title: "ResumePilot Desktop",
    backgroundColor: "#f8fafc",
    // Painting after `ready-to-show` avoids the white flash a visible window
    // produces while its first frame is still being composed.
    show: false,
    webPreferences: {
      // Non-negotiable baseline. `webSecurity` is deliberately not set: the
      // default (true) is what keeps the renderer same-origin restricted.
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      preload: PRELOAD_SCRIPT,
    },
  });

  window.once("ready-to-show", () => window.show());

  // A renderer must never be able to spawn a second window. Anything that
  // would have opened one is handed to the OS browser instead, and only for
  // http(s) URLs.
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) {
      shell.openExternal(url);
    }
    return { action: "deny" };
  });

  // Only the local shell page may be displayed. This blocks a compromised or
  // mistaken link from replacing the app UI with an arbitrary remote page.
  window.webContents.on("will-navigate", (event, url) => {
    if (url !== window.webContents.getURL()) {
      event.preventDefault();
    }
  });

  if (isDevelopment) {
    window.webContents.on("render-process-gone", (_event, details) => {
      console.error("Renderer process gone:", details.reason);
    });
  }

  window.loadFile(SHELL_PAGE);
  return window;
};

app.whenReady().then(() => {
  // Handlers are registered before the first window exists, so a renderer can
  // never fire a call into a half-initialised main process.
  registerIpcHandlers();
  createMainWindow();

  // macOS keeps the app alive with no windows; recreating on dock click is the
  // platform convention. Harmless on Windows, where this never fires.
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
