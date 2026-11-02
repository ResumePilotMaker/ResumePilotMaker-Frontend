// Sandboxed preload: the only code in the app that may talk to both the
// renderer world and Electron's IPC layer.
//
// Plain CommonJS on purpose. Electron cannot load an ESM preload into a
// sandboxed renderer (`sandbox: true`), so this file must stay `.cjs` even
// though the rest of the project is ESM.
//
// Rules that keep this boundary narrow:
//   - never expose `ipcRenderer` (or `require`) itself
//   - every method is a named wrapper around exactly one channel
//   - no generic send(channel, payload) escape hatch
//   - only structured-cloneable values cross the bridge
const { contextBridge, ipcRenderer } = require("electron");

const desktopApi = {
  app: {
    // Harmless capability used to prove the main <-> renderer round trip.
    // Returns sanitized metadata, never file system paths.
    getInfo: () => ipcRenderer.invoke("app:get-info"),
  },
  system: {
    // Read-only backend probe. The actual HTTP request happens in the main
    // process; the renderer receives only the health payload.
    health: () => ipcRenderer.invoke("system:health"),
  },
  auth: {
    // Credentials cross the bridge; the issued JWT does not. Main stores it
    // encrypted and attaches it to later requests itself.
    login: (payload) => ipcRenderer.invoke("auth:login", payload),
    register: (payload) => ipcRenderer.invoke("auth:register", payload),
    logout: () => ipcRenderer.invoke("auth:logout"),
    getSession: () => ipcRenderer.invoke("auth:get-session"),
  },
  templates: {
    // Returns the API response body ({ success, templates|template, message })
    // so the renderer adapter can keep the existing axios-shaped contract.
    list: () => ipcRenderer.invoke("templates:list"),
    get: (id) => ipcRenderer.invoke("templates:get", id),
  },
  resumes: {
    list: () => ipcRenderer.invoke("resumes:list"),
    get: (id) => ipcRenderer.invoke("resumes:get", id),
    create: (payload) => ipcRenderer.invoke("resumes:create", payload),
    update: (id, payload) => ipcRenderer.invoke("resumes:update", id, payload),
    remove: (id) => ipcRenderer.invoke("resumes:remove", id),
    // Saves the draft shown in the editor as an A4 PDF. The draft travels to
    // main (unsaved edits included); the chosen path and the file never come
    // back through this channel, only a result summary.
    exportPdf: (payload) => ipcRenderer.invoke("resumes:export-pdf", payload),
  },
  career: {
    jobs: (filters) => ipcRenderer.invoke("career:jobs", filters),
    analyse: (resume) => ipcRenderer.invoke("career:analyse", resume),
    analyseFile: (file) => ipcRenderer.invoke("career:analyse-file", file),
  },
  print: {
    // Only the hidden print window calls these two. Main rejects them from any
    // other frame, so they are useless to the editor itself.
    getJob: (jobId) => ipcRenderer.invoke("print:get-job", jobId),
    ready: (jobId) => ipcRenderer.invoke("print:ready", jobId),
  },
};

contextBridge.exposeInMainWorld("resumePilotDesktop", desktopApi);
