import { app, BrowserWindow, dialog, ipcMain, safeStorage, shell } from "electron";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createUrlPolicy } from "./urlPolicy.js";
import { fetchHealth, requestJson, resolveApiOrigin } from "./apiClient.js";
import { createAuthService } from "./authService.js";
import { createTokenStore } from "./authStore.js";
import { createDataService } from "./dataService.js";
import {
  ACCOUNT_ADMIN_CHANNELS,
  createAccountAdminService,
} from "./accountAdminService.js";
import { createPdfService, createPrintJobStore } from "./pdfService.js";
import {
  CONFIG_FILE_NAME,
  resolveConfiguredApiUrl,
} from "./appConfig.js";

/**
 * Electron main process.
 *
 * Milestone 3: the window now hosts the real Vite renderer.
 *
 *   development  -> http://localhost:5173 (Vite dev server, hot reload intact)
 *   production   -> dist-desktop/index.html (relative asset URLs, see
 *                   `npm run build:desktop`)
 *
 * `RESUMEPILOT_USE_DIST=1` forces the file:// path in development so the
 * production bundle can be exercised without packaging anything.
 *
 * The privileged surface stays where Milestone 2 left it: one sender-checked
 * IPC channel, no Node in the renderer, no navigation to outside pages.
 */

app.setName("ResumePilot");
// Groups taskbar entries and notifications under one identity, and must match
// the `appId` in the electron-builder configuration.
app.setAppUserModelId("com.resumepilot.desktop");

const isDevelopment = !app.isPackaged;

const ELECTRON_DIR = import.meta.dirname;
const PROJECT_ROOT = path.join(ELECTRON_DIR, "..");
const SHELL_PAGE = path.join(ELECTRON_DIR, "shell.html");
const PRELOAD_SCRIPT = path.join(ELECTRON_DIR, "preload.cjs");
const DESKTOP_DIST_INDEX = path.join(PROJECT_ROOT, "dist-desktop", "index.html");

const DEV_SERVER_URL =
  process.env.RESUMEPILOT_RENDERER_URL || "http://localhost:5173";
const DEV_SERVER_ORIGIN = new URL(DEV_SERVER_URL).origin;

// Validated once at boot: a misconfigured API URL should fail loudly here
// rather than turn every later request into a confusing failure. A packaged
// build cannot read a shell environment, so the endpoint comes from
// `<userData>/config.json` (or an env override) instead of being compiled in.
const API_CONFIG_PATH = path.join(app.getPath("userData"), CONFIG_FILE_NAME);

const apiConfig = (() => {
  try {
    const resolved = resolveConfiguredApiUrl({
      env: process.env,
      configPath: API_CONFIG_PATH,
    });
    return { ...resolved, origin: resolveApiOrigin(resolved.apiUrl) };
  } catch (error) {
    return { error };
  }
})();

const API_ORIGIN = apiConfig.error ? null : apiConfig.origin;

const useDevServer =
  isDevelopment && process.env.RESUMEPILOT_USE_DIST !== "1";

// Pages this app is allowed to display, plus (in development only) the exact
// Vite origin. Everything else — including any remote page a link points at —
// is rejected by `will-navigate` and by the IPC sender check.
const isAppUrl = createUrlPolicy({
  appFileUrls: [SHELL_PAGE, DESKTOP_DIST_INDEX].map(
    (page) => pathToFileURL(page).href,
  ),
  devOrigin: useDevServer ? DEV_SERVER_ORIGIN : null,
});

const describeLoadFailure = () =>
  useDevServer
    ? `Could not reach the Vite dev server at ${DEV_SERVER_URL}. Start it with "npm run dev" in the frontend folder.`
    : "Could not load the desktop bundle. Run \"npm run build:desktop\" first.";

/** Rejects any IPC call that did not come from this app's own page. */
const assertTrustedFrame = (event) => {
  if (!isAppUrl(event.senderFrame?.url)) {
    throw new Error("Blocked IPC call from an untrusted frame");
  }
};

/**
 * Builds the services that talk to the backend. The session file lives in the
 * OS app-data directory, encrypted with OS facilities by safeStorage; the token
 * is shared by auth and data access but never reaches the renderer.
 */
const createBackend = () => {
  const store = createTokenStore({
    filePath: path.join(app.getPath("userData"), "session.bin"),
    crypto: {
      isAvailable: () => safeStorage.isEncryptionAvailable(),
      encrypt: (value) => safeStorage.encryptString(value),
      decrypt: (buffer) => safeStorage.decryptString(buffer),
    },
  });

  return {
    auth: createAuthService({ apiOrigin: API_ORIGIN, requestJson, store }),
    data: createDataService({ apiOrigin: API_ORIGIN, requestJson, store }),
    accountAdmin: createAccountAdminService({ apiOrigin: API_ORIGIN, requestJson, store }),
  };
};

/**
 * Every privileged channel is registered here, once, with an explicit name.
 * There is deliberately no generic `invoke(channel)` handler: adding a
 * capability must be a code change that a reviewer can see.
 */
const registerIpcHandlers = () => {
  const { auth, data, accountAdmin } = createBackend();
  const pdf = createPdfService({
    jobs: printJobs,
    renderPdf,
    chooseSavePath,
    writeFile: (filePath, bytes) => fs.writeFile(filePath, bytes),
  });

  ipcMain.handle("app:get-info", (event) => {
    assertTrustedFrame(event);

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

  // First real network capability, deliberately limited to a read-only probe.
  // The request is made here so the renderer never needs the API URL, a CORS
  // exception, or (later) a token.
  ipcMain.handle("system:health", async (event) => {
    assertTrustedFrame(event);

    const health = await fetchHealth(API_ORIGIN);
    return { ok: health.status === "ok", apiOrigin: API_ORIGIN, ...health };
  });

  // Auth: the renderer sends credentials and receives a user, never a token.
  ipcMain.handle("auth:login", async (event, payload) => {
    assertTrustedFrame(event);
    return auth.login(payload);
  });

  ipcMain.handle("auth:register", async (event, payload) => {
    assertTrustedFrame(event);
    return auth.register(payload);
  });

  ipcMain.handle("auth:get-session", async (event) => {
    assertTrustedFrame(event);
    return auth.getSession();
  });

  ipcMain.handle("auth:logout", async (event) => {
    assertTrustedFrame(event);
    return auth.logout();
  });

  // Templates and resumes. Every call is an explicit channel; the renderer can
  // neither choose a URL nor reach the token.
  ipcMain.handle("templates:list", async (event) => {
    assertTrustedFrame(event);
    return data.templates.list();
  });

  ipcMain.handle("templates:get", async (event, id) => {
    assertTrustedFrame(event);
    return data.templates.get(id);
  });

  ipcMain.handle("resumes:list", async (event) => {
    assertTrustedFrame(event);
    return data.resumes.list();
  });

  ipcMain.handle("resumes:get", async (event, id) => {
    assertTrustedFrame(event);
    return data.resumes.get(id);
  });

  ipcMain.handle("resumes:create", async (event, payload) => {
    assertTrustedFrame(event);
    return data.resumes.create(payload);
  });

  ipcMain.handle("resumes:update", async (event, id, payload) => {
    assertTrustedFrame(event);
    return data.resumes.update(id, payload);
  });

  ipcMain.handle("resumes:remove", async (event, id) => {
    assertTrustedFrame(event);
    return data.resumes.remove(id);
  });

  ipcMain.handle("career:jobs", async (event, query) => {
    assertTrustedFrame(event);
    return data.career.jobs(query);
  });

  ipcMain.handle("career:analyse", async (event, resume) => {
    assertTrustedFrame(event);
    return data.career.analyse(resume);
  });

  ipcMain.handle("career:analyse-file", async (event, file) => {
    assertTrustedFrame(event);
    return data.career.analyseFile(file);
  });

  // Account + admin: one handler per entry of the explicit channel table in
  // accountAdminService.js (no wildcard channel). The API still enforces
  // roles; these handlers only carry the call and the stored token.
  for (const [channel, [group, method]] of Object.entries(ACCOUNT_ADMIN_CHANNELS)) {
    ipcMain.handle(channel, async (event, ...args) => {
      assertTrustedFrame(event);
      return accountAdmin[group][method](...args);
    });
  }

  // PDF export: the renderer hands over the draft it is displaying (saved or
  // not) and gets back a plain result, never a file handle.
  ipcMain.handle("resumes:export-pdf", async (event, payload) => {
    assertTrustedFrame(event);
    return pdf.exportPdf(payload, {
      parentWindow: BrowserWindow.fromWebContents(event.sender),
    });
  });

  ipcMain.handle("print:get-job", (event, jobId) => {
    assertTrustedFrame(event);
    if (!printWindowIds.has(event.sender.id)) {
      throw new Error("Blocked print request from a non-print window");
    }

    const job = printJobs.get(jobId);
    if (!job) {
      throw new Error("This PDF export has expired");
    }
    return job;
  });

  // The print window reports that its layout (fonts included) is final, which
  // is what keeps the first rendered page from being measured mid-paint.
  ipcMain.handle("print:ready", (event, jobId) => {
    assertTrustedFrame(event);
    if (!printWindowIds.has(event.sender.id)) {
      throw new Error("Blocked print request from a non-print window");
    }
    return { acknowledged: settlePrintReady(jobId) };
  });
};

/**
 * PDF export.
 *
 * A hidden window renders the print route from the same bundle (with the same
 * preload) and `printToPDF` writes A4 pages. The draft reaches that window
 * through a short-lived job store rather than the URL, so nothing in it is
 * truncated and the renderer still never touches the file system.
 */
const printJobs = createPrintJobStore();

// Only a print window may read a job or report it ready. Tracking webContents
// ids keeps that check honest even if two exports overlap.
const printWindowIds = new Set();
const pendingPrintReady = new Map();
const PRINT_READY_TIMEOUT_MS = 20_000;

/** Resolves (or rejects) the render wait for one job; false if already settled. */
const settlePrintReady = (jobId, error) => {
  const pending = pendingPrintReady.get(jobId);
  if (!pending) return false;
  pendingPrintReady.delete(jobId);
  clearTimeout(pending.timer);
  if (error) pending.reject(error);
  else pending.resolve();
  return true;
};

const waitForPrintReady = (jobId) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pendingPrintReady.delete(jobId);
      reject(new Error("Timed out while preparing the PDF"));
    }, PRINT_READY_TIMEOUT_MS);
    pendingPrintReady.set(jobId, { resolve, reject, timer });
  });

// The dev server uses BrowserRouter, so the print route has to be a real path
// there; the packaged bundle is loaded from file:// and therefore hash-routed.
const printUrl = (jobId) =>
  useDevServer
    ? `${DEV_SERVER_URL}/print/${jobId}`
    : `${pathToFileURL(DESKTOP_DIST_INDEX).href}#/print/${jobId}`;

const createPrintWindow = () => {
  const printWindow = new BrowserWindow({
    show: false,
    width: 830,
    height: 1180,
    backgroundColor: "#ffffff",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      preload: PRELOAD_SCRIPT,
    },
  });

  const contentsId = printWindow.webContents.id;
  printWindowIds.add(contentsId);
  printWindow.on("closed", () => printWindowIds.delete(contentsId));

  printWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  printWindow.webContents.on("will-navigate", (event, url) => {
    if (!isAppUrl(url)) event.preventDefault();
  });

  return printWindow;
};

const renderPdf = async ({ jobId }) => {
  const ready = waitForPrintReady(jobId);
  // The wait is settled below in every exit path; this handler only exists so
  // an early navigation failure cannot surface as an unhandled rejection.
  ready.catch(() => {});

  const printWindow = createPrintWindow();
  printWindow.webContents.on("did-fail-load", (_event, code, description) => {
    settlePrintReady(jobId, new Error(`Could not prepare the PDF (${code} ${description})`));
  });
  printWindow.webContents.on("render-process-gone", () => {
    settlePrintReady(jobId, new Error("Could not prepare the PDF"));
  });

  try {
    await printWindow.loadURL(printUrl(jobId));
    await ready;

    return await printWindow.webContents.printToPDF({
      pageSize: "A4",
      landscape: false,
      printBackground: true,
      // The print route declares `@page { size: A4; margin: 0 }`, so the PDF
      // page box comes from CSS instead of a second, possibly different size.
      preferCSSPageSize: true,
      margins: { marginType: "none" },
    });
  } catch (error) {
    settlePrintReady(jobId, error);
    throw error;
  } finally {
    if (!printWindow.isDestroyed()) printWindow.destroy();
  }
};

const documentsDirectory = () => {
  try {
    return app.getPath("documents");
  } catch {
    return app.getPath("home");
  }
};

const chooseSavePath = async ({ filename, parentWindow }) => {
  // Development-only automation hook: lets the export run end to end without a
  // native dialog. A packaged build always shows the dialog.
  const outputDir = app.isPackaged ? null : process.env.RESUMEPILOT_PDF_OUTPUT_DIR;
  if (outputDir) {
    await fs.mkdir(outputDir, { recursive: true });
    return path.join(outputDir, filename);
  }

  const options = {
    title: "Save resume as PDF",
    defaultPath: path.join(documentsDirectory(), filename),
    filters: [{ name: "PDF document", extensions: ["pdf"] }],
    properties: ["createDirectory", "showOverwriteConfirmation"],
  };

  const result =
    parentWindow && !parentWindow.isDestroyed()
      ? await dialog.showSaveDialog(parentWindow, options)
      : await dialog.showSaveDialog(options);

  return result.canceled ? null : result.filePath;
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

  // Only this app's own pages may be displayed. Client-side route changes do
  // not fire this event, so the SPA router is unaffected.
  window.webContents.on("will-navigate", (event, url) => {
    if (!isAppUrl(url)) {
      event.preventDefault();
    }
  });

  // A missing dev server or an unbuilt bundle is a setup problem, not a crash.
  // Show the local shell page with a readable hint instead of Chromium's
  // offline error screen.
  window.webContents.on(
    "did-fail-load",
    (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
      if (!isMainFrame) return;
      console.error(
        `Renderer failed to load ${validatedURL}: ${errorCode} ${errorDescription}`,
      );
      console.error(describeLoadFailure());
      if (window.webContents.getURL() !== pathToFileURL(SHELL_PAGE).href) {
        window.loadFile(SHELL_PAGE);
      }
    },
  );

  if (isDevelopment) {
    window.webContents.on("render-process-gone", (_event, details) => {
      console.error("Renderer process gone:", details.reason);
    });
  }

  if (useDevServer) {
    window.loadURL(DEV_SERVER_URL);
  } else {
    window.loadFile(DESKTOP_DIST_INDEX);
  }

  return window;
};

app.whenReady().then(() => {
  // No window exists yet, so a native dialog is the only way to explain a bad
  // endpoint. Quitting beats running with a backend the app cannot reach.
  if (!API_ORIGIN) {
    dialog.showErrorBox(
      "ResumePilot configuration error",
      apiConfig.error?.message || "The API endpoint is not configured.",
    );
    app.quit();
    return;
  }

  console.info(`API endpoint: ${API_ORIGIN} (from ${apiConfig.source})`);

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
