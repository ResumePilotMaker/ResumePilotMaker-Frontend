import { app, BrowserWindow, shell } from "electron";
import path from "node:path";

/**
 * Milestone 1: minimal secure shell.
 *
 * This window intentionally loads a local placeholder page, not the Vite app.
 * The renderer surface is kept as small as possible:
 *   - no preload bridge yet (Milestone 2)
 *   - no Node.js in the renderer
 *   - one BrowserWindow, local file only, no navigation
 *
 * Electron is ESM here (package.json sets "type": "module"). A sandboxed
 * *preload* cannot be ESM, so the bridge added in Milestone 2 will be a
 * separate .cjs file.
 */

// Electron's default app name is the package name ("frontend"), which would
// show up in the window title and later in OS-level menus and install paths.
app.setName("ResumePilot");

const isDevelopment = !app.isPackaged;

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
      preload: undefined,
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

  window.loadFile(path.join(import.meta.dirname, "shell.html"));
  return window;
};

app.whenReady().then(() => {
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
