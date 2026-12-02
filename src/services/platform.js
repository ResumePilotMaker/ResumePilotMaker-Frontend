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

const unauthenticated = () => {
  const error = new Error("Not authenticated");
  error.response = { status: 401, data: { message: "Not authenticated" } };
  return error;
};

export const authApi = {
  async login(credentials) {
    if (!isDesktop) return webAuthApi.login(credentials);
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

export const accountApi = routeApi(webAccountApi, "account");

export const adminApi = routeApi(webAdminApi, "admin");

export const applyReissuedToken = (token) => {
  if (!isDesktop && typeof token === "string" && token) {
    localStorage.setItem("token", token);
  }
};
