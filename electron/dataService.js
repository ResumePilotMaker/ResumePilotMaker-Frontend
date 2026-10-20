/**
 * Main-process data access for templates and resumes.
 *
 * All requests are made from here, so desktop builds never depend on CORS,
 * cookies, or a renderer-visible token. Ids and payloads cross an IPC boundary
 * and are therefore validated before they are interpolated into a URL or sent
 * to the API.
 */

// Template ids are slugs ("china-tech-002"); resume ids are UUIDs. Both fit.
const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_PAYLOAD_BYTES = 100_000; // matches the API's default JSON body limit

const requireId = (id, label) => {
  if (typeof id !== "string" || !ID_PATTERN.test(id)) {
    throw new Error(`Invalid ${label}`);
  }
  return id;
};

const serializeResume = (payload) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Invalid resume payload");
  }
  const body = JSON.stringify(payload);
  if (Buffer.byteLength(body) > MAX_PAYLOAD_BYTES) {
    throw new Error("Resume payload is too large");
  }
  return body;
};

/**
 * @param {object} options
 * @param {string} options.apiOrigin
 * @param {(url: string, options?: object) => Promise<any>} options.requestJson
 * @param {{ load(): Promise<string|null> }} options.store
 */
export const createDataService = ({ apiOrigin, requestJson, store }) => {
  const authorized = async (path, options = {}) => {
    const token = await store.load();
    if (!token) {
      const error = new Error("Not authenticated");
      error.status = 401;
      throw error;
    }

    return requestJson(`${apiOrigin}${path}`, {
      ...options,
      headers: { ...options.headers, Authorization: `Bearer ${token}` },
    });
  };

  const sendJson = (method, path, payload) =>
    authorized(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: serializeResume(payload),
    });

  return {
    templates: {
      // Public catalogue: no token needed, but still fetched from main so the
      // packaged app needs no CORS exception.
      list: () => requestJson(`${apiOrigin}/api/templates`),
      // `async` so a rejected payload/argument always surfaces as a rejected
      // promise, never as a synchronous throw the caller might not catch.
      get: async (id) =>
        requestJson(
          `${apiOrigin}/api/templates/${encodeURIComponent(requireId(id, "template id"))}`,
        ),
    },

    resumes: {
      list: () => authorized("/api/resumes"),
      get: async (id) =>
        authorized(`/api/resumes/${encodeURIComponent(requireId(id, "resume id"))}`),
      create: async (payload) => sendJson("POST", "/api/resumes", payload),
      update: async (id, payload) =>
        sendJson(
          "PUT",
          `/api/resumes/${encodeURIComponent(requireId(id, "resume id"))}`,
          payload,
        ),
      remove: async (id) =>
        authorized(
          `/api/resumes/${encodeURIComponent(requireId(id, "resume id"))}`,
          { method: "DELETE" },
        ),
    },
  };
};
