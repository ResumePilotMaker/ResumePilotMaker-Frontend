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

app.setName("ResumePilot");
app.setAppUserModelId("com.resumepilot.desktop");

const isDevelopment = !app.isPackaged;

const ELECTRON_DIR = import.meta.dirname;
const PROJECT_ROOT = path.join(ELECTRON_DIR, "..");
const SHELL_PAGE = path.join(ELECTRON_DIR, "shell.html");
const PRELOAD_SCRIPT = path.join(ELECTRON_DIR, "preload.cjs");
const DESKTOP_DIST_INDEX = path.join(PROJECT_ROOT, "dist-desktop", "index.html");
const APP_ICON = path.join(PROJECT_ROOT, "build", "icon.png");

const DEV_SERVER_URL =
  process.env.RESUMEPILOT_RENDERER_URL || "http://localhost:5173";
const DEV_SERVER_ORIGIN = new URL(DEV_SERVER_URL).origin;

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

const assertTrustedFrame = (event) => {
  if (!isAppUrl(event.senderFrame?.url)) {
    throw new Error("Blocked IPC call from an untrusted frame");
  }
};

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

  ipcMain.handle("system:health", async (event) => {
    assertTrustedFrame(event);

    const health = await fetchHealth(API_ORIGIN);
    return { ok: health.status === "ok", apiOrigin: API_ORIGIN, ...health };
  });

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

  for (const [channel, [group, method]] of Object.entries(ACCOUNT_ADMIN_CHANNELS)) {
    ipcMain.handle(channel, async (event, ...args) => {
      assertTrustedFrame(event);
      return accountAdmin[group][method](...args);
    });
  }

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

  ipcMain.handle("print:ready", (event, jobId) => {
    assertTrustedFrame(event);
    if (!printWindowIds.has(event.sender.id)) {
      throw new Error("Blocked print request from a non-print window");
    }
    return { acknowledged: settlePrintReady(jobId) };
  });
};

const printJobs = createPrintJobStore();

const printWindowIds = new Set();
const pendingPrintReady = new Map();
const PRINT_READY_TIMEOUT_MS = 20_000;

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
    icon: APP_ICON,
    backgroundColor: "#f8fafc",
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      preload: PRELOAD_SCRIPT,
    },
  });

  window.once("ready-to-show", () => window.show());

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) {
      shell.openExternal(url);
    }
    return { action: "deny" };
  });

  window.webContents.on("will-navigate", (event, url) => {
    if (!isAppUrl(url)) {
      event.preventDefault();
    }
  });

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
  if (!API_ORIGIN) {
    dialog.showErrorBox(
      "ResumePilot configuration error",
      apiConfig.error?.message || "The API endpoint is not configured.",
    );
    app.quit();
    return;
  }

  console.info(`API endpoint: ${API_ORIGIN} (from ${apiConfig.source})`);

  registerIpcHandlers();
  createMainWindow();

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
