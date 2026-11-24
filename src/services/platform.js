import axios from "axios";
import {
  API_ORIGIN,
  authApi as webAuthApi,
  resumeApi as webResumeApi,
  templateApi as webTemplateApi,
  careerApi as webCareerApi,
  accountApi as webAccountApi,
  adminApi as webAdminApi,
} from "./api";

/**
 * The single place where the UI decides how to reach the backend.
 *
 * Web: the browser talks to the Express API directly, exactly as before.
 * Desktop: privileged calls go through the preload bridge into the main
 * process, which owns the API URL and the encrypted token.
 *
 * Auth, health, templates and resumes all route through here, so a component
 * never has to know whether it is running on the web or on the desktop.
 */

// Absent in a normal browser tab. This is the only check the app trusts, and
// the method itself is verified rather than assumed.
const desktopBridge =
  typeof window !== "undefined" ? window.resumePilotDesktop : undefined;

export const isDesktop = Boolean(desktopBridge?.system?.health);

const normalizeHealth = (payload) => ({
  status: typeof payload?.status === "string" ? payload.status : "unknown",
  uptime: Number.isFinite(payload?.uptime) ? payload.uptime : 0,
});

export const systemApi = {
  health: async () => {
    if (isDesktop) {
      // Runs in the main process: no CORS, no cookies, no API URL in the
      // renderer. Errors arrive as a plain message via IPC.
      return normalizeHealth(await desktopBridge.system.health());
    }

    const { data } = await axios.get(`${API_ORIGIN}/health`);
    return normalizeHealth(data);
  },

  ready: async () => {
    if (isDesktop) {
      const health = normalizeHealth(await desktopBridge.system.health());
      const ok = health.status === "ok" || health.status === "ready";
      return {
        ready: ok,
        database: ok ? "connected" : "unknown",
        uptime: health.uptime,
      };
    }

    const { data } = await axios.get(`${API_ORIGIN}/ready`);
    return {
      ready: data?.status === "ready" && data?.database === "connected",
      database: data?.database || "unknown",
      uptime: Number.isFinite(data?.uptime) ? data.uptime : 0,
    };
  },
};

// Electron wraps a rejected `invoke` in a verbose prefix. Strip it so the UI
// shows the same message it would show on the web.
const IPC_ERROR_PREFIX = /^Error invoking remote method '[^']+':\s*(?:Error:\s*)?/;

const toDesktopError = (error) => {
  const message = String(error?.message ?? error).replace(IPC_ERROR_PREFIX, "");
  const wrapped = new Error(message);
  wrapped.desktop = true;
  return wrapped;
};

const callDesktop = async (operation) => {
  try {
    return await operation();
  } catch (error) {
    throw toDesktopError(error);
  }
};

// The rest of the app branches on `error.response.status`, so a desktop 401 has
// to look like an axios 401 rather than a plain IPC failure.
const unauthenticated = () => {
  const error = new Error("Not authenticated");
  error.response = { status: 401, data: { message: "Not authenticated" } };
  return error;
};

export const authApi = {
  async login(credentials) {
    if (!isDesktop) return webAuthApi.login(credentials);
    // Main returns { user, message, persisted }; the token stays in main.
    return { data: await callDesktop(() => desktopBridge.auth.login(credentials)) };
  },

  async register(details) {
    if (!isDesktop) return webAuthApi.register(details);
    return { data: await callDesktop(() => desktopBridge.auth.register(details)) };
  },

  async logout() {
    if (!isDesktop) return webAuthApi.logout();
    await callDesktop(() => desktopBridge.auth.logout());
  },

  async getMe() {
    if (!isDesktop) return webAuthApi.getMe();

    const session = await callDesktop(() => desktopBridge.auth.getSession());
    if (!session?.user) {
      throw unauthenticated();
    }
    return { data: { user: session.user } };
  },
};

// The desktop bridge returns the API's own JSON body; wrapping it in { data }
// keeps every consumer reading `response.data.*`, exactly as with axios.
export const templateApi = {
  async getTemplates() {
    if (!isDesktop) return webTemplateApi.getTemplates();
    return { data: await callDesktop(() => desktopBridge.templates.list()) };
  },

  async getTemplateById(id) {
    if (!isDesktop) return webTemplateApi.getTemplateById(id);
    return { data: await callDesktop(() => desktopBridge.templates.get(id)) };
  },
};

/**
 * A4 PDF export. Desktop-only: the browser cannot write a file without a user
 * gesture on a download, and the existing web behaviour is left untouched.
 */
export const pdfApi = {
  isSupported: isDesktop,

  async exportResume(resume, template) {
    if (!isDesktop) {
      throw new Error("PDF export is available in the desktop app");
    }
    return callDesktop(() =>
      desktopBridge.resumes.exportPdf({ resume, template }),
    );
  },
};

/**
 * The hidden print window's half of the export handshake. The editor never
 * calls these; main rejects them from any frame that is not a print window.
 */
export const printApi = {
  async getJob(jobId) {
    if (!isDesktop) {
      throw new Error("Print jobs are only available in the desktop app");
    }
    return callDesktop(() => desktopBridge.print.getJob(jobId));
  },

  async ready(jobId) {
    if (!isDesktop) return { acknowledged: false };
    return callDesktop(() => desktopBridge.print.ready(jobId));
  },
};

export const resumeApi = {
  async getResumes() {
    if (!isDesktop) return webResumeApi.getResumes();
    return { data: await callDesktop(() => desktopBridge.resumes.list()) };
  },

  async getResumeById(id) {
    if (!isDesktop) return webResumeApi.getResumeById(id);
    return { data: await callDesktop(() => desktopBridge.resumes.get(id)) };
  },

  async createResume(payload) {
    if (!isDesktop) return webResumeApi.createResume(payload);
    return { data: await callDesktop(() => desktopBridge.resumes.create(payload)) };
  },

  async updateResume(id, payload) {
    if (!isDesktop) return webResumeApi.updateResume(id, payload);
    return { data: await callDesktop(() => desktopBridge.resumes.update(id, payload)) };
  },

  async duplicateResume(id) {
    if (!isDesktop) return webResumeApi.duplicateResume(id);
    if (typeof desktopBridge?.resumes?.duplicate === "function") {
      return { data: await callDesktop(() => desktopBridge.resumes.duplicate(id)) };
    }
    // Graceful fallback for desktop builds whose preload bridge predates
    // the dedicated duplicate IPC channel.
    const existing = await callDesktop(() => desktopBridge.resumes.get(id));
    const source = existing?.resume || existing;
    if (!source) {
      throw new Error("Resume not found");
    }
    const { _id, userId, createdAt, updatedAt, ...rest } = source;
    void _id;
    void userId;
    void createdAt;
    void updatedAt;
    const baseTitle = String(source.title || "Untitled Resume").trim();
    const copyPayload = {
      ...rest,
      title: `${baseTitle} (Copy)`.slice(0, 140),
    };
    return {
      data: await callDesktop(() => desktopBridge.resumes.create(copyPayload)),
    };
  },

  async deleteResume(id) {
    if (!isDesktop) return webResumeApi.deleteResume(id);
    return { data: await callDesktop(() => desktopBridge.resumes.remove(id)) };
  },
};

export const careerApi = {
  async getJobs(filters = {}) {
    if (!isDesktop) return webCareerApi.getJobs(filters);
    return { data: await callDesktop(() => desktopBridge.career.jobs(filters)) };
  },

  async getHistory(limit = 10) {
    if (!isDesktop) return webCareerApi.getHistory(limit);
    if (typeof desktopBridge?.career?.history !== "function") {
      return { data: { latest: null, history: [] } };
    }
    return { data: await callDesktop(() => desktopBridge.career.history(limit)) };
  },

  async deleteHistory(id) {
    if (!isDesktop) return webCareerApi.deleteHistory(id);
    if (typeof desktopBridge?.career?.deleteHistory !== "function") {
      throw new Error("History deletion is not available in this desktop build");
    }
    return { data: await callDesktop(() => desktopBridge.career.deleteHistory(id)) };
  },

  async analyseResume(resume, domain) {
    if (!isDesktop) return webCareerApi.analyseResume(resume, domain);
    return {
      data: await callDesktop(() =>
        desktopBridge.career.analyse(
          domain && domain !== "All" ? { ...resume, __domain: domain } : resume,
        ),
      ),
    };
  },

  async analyseFile(file, domain) {
    if (!isDesktop) return webCareerApi.analyseFile(file, domain);
    const bytes = new Uint8Array(await file.arrayBuffer());
    return {
      data: await callDesktop(() =>
        desktopBridge.career.analyseFile({
          name: file.name,
          type: file.type,
          bytes,
          domain,
        }),
      ),
    };
  },
};

/**
 * Builds a platform-routed API object from a web implementation and the name
 * of the matching desktop bridge group. Every method keeps the axios contract
 * (`{ data }`), so callers are identical on both platforms.
 */
const routeApi = (webApi, bridgeGroup) =>
  Object.fromEntries(
    Object.keys(webApi).map((method) => [
      method,
      async (...args) => {
        if (!isDesktop) return webApi[method](...args);
        const bridge = desktopBridge?.[bridgeGroup]?.[method];
        if (typeof bridge !== "function") {
          throw new Error(`${bridgeGroup}.${method} is not available in this desktop build`);
        }
        return { data: await callDesktop(() => bridge(...args)) };
      },
    ]),
  );

/** Profile, password and email management (see services/api.js#accountApi). */
export const accountApi = routeApi(webAccountApi, "account");

/** Admin console + super-admin user management (see services/api.js#adminApi). */
export const adminApi = routeApi(webAdminApi, "admin");

/**
 * Applies a token re-issued by the API (password change). Web keeps the token
 * in localStorage for the request interceptor; on desktop main already stored
 * it, so there is nothing to do in the renderer.
 */
export const applyReissuedToken = (token) => {
  if (!isDesktop && typeof token === "string" && token) {
    localStorage.setItem("token", token);
  }
};
