
const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_PAYLOAD_BYTES = 100_000;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_UPLOAD_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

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
      list: () => requestJson(`${apiOrigin}/api/templates`),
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
    career: {
        jobs: async (filters = {}) => {
          if (!filters || typeof filters !== "object" || Array.isArray(filters)) {
            throw new Error("Invalid career filters");
          }
          const query = new URLSearchParams();
          for (const [key, value] of Object.entries(filters)) {
            if (value) query.set(key, String(value));
          }
          const suffix = query.toString() ? `?${query.toString()}` : "";
          const token = await store.load();
          return requestJson(`${apiOrigin}/api/career/jobs${suffix}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          });
        },
        analyse: async (resume) => {
          const domain =
            resume && typeof resume === "object" && typeof resume.__domain === "string"
              ? resume.__domain
              : undefined;
          const cleanResume =
            resume && typeof resume === "object" && !Array.isArray(resume)
              ? Object.fromEntries(
                  Object.entries(resume).filter(([key]) => key !== "__domain"),
                )
              : resume;
          const token = await store.load();
          return requestJson(`${apiOrigin}/api/career/analyse`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: serializeResume({
              resume: cleanResume,
              ...(domain ? { domain } : {}),
            }),
          });
        },
      analyseFile: async (file) => {
          const inferredType =
            file?.type ||
            (/\.pdf$/i.test(file?.name || "")
              ? "application/pdf"
              : /\.docx$/i.test(file?.name || "")
                ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                : "");
          if (
            !file ||
            !ALLOWED_UPLOAD_TYPES.has(inferredType) ||
            typeof file.name !== "string" ||
            !(file.bytes instanceof Uint8Array)
          ) {
            throw new Error("Invalid PDF upload");
          }
          if (file.bytes.byteLength > MAX_UPLOAD_BYTES) {
            throw new Error("Uploaded file is too large");
          }
          const token = await store.load();
          const form = new FormData();
          form.append("resume", new Blob([file.bytes], { type: inferredType }), file.name);
          if (typeof file.domain === "string" && file.domain && file.domain !== "All") {
            form.append("domain", file.domain);
          }
          return requestJson(`${apiOrigin}/api/career/analyse-file`, {
            method: "POST",
            headers: token ? { Authorization: "Bearer " + token } : undefined,
            body: form,
          });
      },
    },
  };
};
