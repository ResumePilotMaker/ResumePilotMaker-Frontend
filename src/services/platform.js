import axios from "axios";
import { API_ORIGIN } from "./api";

/**
 * The single place where the UI decides how to reach the backend.
 *
 * Web: the browser talks to the Express API directly, exactly as before.
 * Desktop: privileged calls go through the preload bridge into the main
 * process, which owns the API URL and (in Milestone 6) the encrypted token.
 *
 * Only `system.health` is wired for now. Auth, templates and resumes move over
 * in the next milestones, one capability at a time.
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
