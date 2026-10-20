import axios from "axios";
import { API_ORIGIN, authApi as webAuthApi } from "./api";

/**
 * The single place where the UI decides how to reach the backend.
 *
 * Web: the browser talks to the Express API directly, exactly as before.
 * Desktop: privileged calls go through the preload bridge into the main
 * process, which owns the API URL and the encrypted token.
 *
 * Auth and health are wired for now. Templates and resumes move over in the
 * next milestone.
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
