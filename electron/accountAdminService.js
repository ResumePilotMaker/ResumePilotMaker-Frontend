/**
 * Main-process access to the account and admin APIs.
 *
 * Same rules as dataService.js:
 *   - every capability is a named method (no "call any URL" escape hatch)
 *   - everything arriving over IPC is validated before it reaches a URL/body
 *   - the JWT never leaves the main process; when the API issues a new token
 *     (password change) it goes straight into the encrypted store
 */

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_OR_UUID_PATTERN = /^[A-Za-z0-9_-]{1,191}$/;
const TOKEN_PATTERN = /^[a-f0-9]{32,128}$/i;
const MAX_BODY_BYTES = 100_000;
const MAX_DOMAIN_LENGTH = 191;

const invalid = (label) => new Error(`Invalid ${label}`);

const requireUuid = (value, label) => {
  if (typeof value !== "string" || !UUID_PATTERN.test(value)) throw invalid(label);
  return value;
};

const requireSlugOrUuid = (value, label) => {
  if (typeof value !== "string" || !SLUG_OR_UUID_PATTERN.test(value)) throw invalid(label);
  return value;
};

const requireToken = (value) => {
  const token = typeof value === "string" ? value.trim() : "";
  if (!TOKEN_PATTERN.test(token)) throw invalid("token");
  return token;
};

const requireDomainName = (value) => {
  const name = typeof value === "string" ? value.trim() : "";
  if (!name || name.length > MAX_DOMAIN_LENGTH) throw invalid("domain name");
  return name;
};

const requireObject = (value, label) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw invalid(label);
  return value;
};

const serialize = (payload, label = "payload") => {
  const body = JSON.stringify(payload);
  if (Buffer.byteLength(body) > MAX_BODY_BYTES) throw new Error(`${label} is too large`);
  return body;
};

/** Builds a query string from an allow-list of keys only. */
const toQuery = (params, allowedKeys) => {
  if (params === undefined || params === null) return "";
  requireObject(params, "filters");
  const query = new URLSearchParams();
  for (const key of allowedKeys) {
    const value = params[key];
    if (value === undefined || value === null || value === "") continue;
    if (!["string", "number", "boolean"].includes(typeof value)) throw invalid(`filter ${key}`);
    query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `?${text}` : "";
};

const enc = encodeURIComponent;

/**
 * @param {object} options
 * @param {string} options.apiOrigin
 * @param {(url: string, options?: object) => Promise<any>} options.requestJson
 * @param {{ load(): Promise<string|null>, save(token: string): Promise<unknown> }} options.store
 */
export const createAccountAdminService = ({ apiOrigin, requestJson, store }) => {
  const authorized = async (path, { method = "GET", body } = {}) => {
    const token = await store.load();
    if (!token) {
      const error = new Error("Not authenticated");
      error.status = 401;
      throw error;
    }
    return requestJson(`${apiOrigin}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body !== undefined ? serialize(body) : undefined,
    });
  };

  const publicPost = (path, body) =>
    requestJson(`${apiOrigin}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: serialize(body),
    });

  return {
    account: {
      getProfile: () => authorized("/api/users/me"),
      updateProfile: async (changes) =>
        authorized("/api/users/me", { method: "PUT", body: requireObject(changes, "profile") }),

      /** The new token is stored here and never returned to the renderer. */
      changePassword: async (payload) => {
        const { current_password: currentPassword, new_password: newPassword } =
          requireObject(payload, "password change");
        if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
          throw invalid("password change");
        }
        const data = await authorized("/api/users/me/password", {
          method: "PUT",
          body: { current_password: currentPassword, new_password: newPassword },
        });
        if (data?.token) await store.save(data.token);
        const rest = { ...(data ?? {}) };
        delete rest.token;
        return rest;
      },

      requestEmailChange: async (payload) => {
        const { new_email: newEmail, password } = requireObject(payload, "email change");
        if (typeof newEmail !== "string" || typeof password !== "string") {
          throw invalid("email change");
        }
        return authorized("/api/users/me/email", {
          method: "POST",
          body: { new_email: newEmail.trim(), password },
        });
      },

      confirmEmailChange: async (token) =>
        publicPost("/api/users/email/confirm", { token: requireToken(token) }),

      forgotPassword: async (email) => {
        if (typeof email !== "string" || !email.trim() || email.length > 255) {
          throw invalid("email");
        }
        return publicPost("/api/auth/password/forgot", { email: email.trim() });
      },

      resetPassword: async (payload) => {
        const { token, new_password: newPassword } = requireObject(payload, "password reset");
        if (typeof newPassword !== "string") throw invalid("password reset");
        return publicPost("/api/auth/password/reset", {
          token: requireToken(token),
          new_password: newPassword,
        });
      },
    },

    admin: {
      listTemplates: () => authorized("/api/admin/templates"),
      createTemplate: async (payload) =>
        authorized("/api/admin/templates", { method: "POST", body: requireObject(payload, "template") }),
      updateTemplate: async (id, changes) =>
        authorized(`/api/admin/templates/${enc(requireSlugOrUuid(id, "template id"))}`, {
          method: "PUT",
          body: requireObject(changes, "template"),
        }),

      listDomains: () => authorized("/api/admin/domains"),
      getDomain: async (name) => authorized(`/api/admin/domains/${enc(requireDomainName(name))}`),
      createDomain: async (payload) =>
        authorized("/api/admin/domains", { method: "POST", body: requireObject(payload, "domain") }),
      renameDomain: async (name, newName) =>
        authorized(`/api/admin/domains/${enc(requireDomainName(name))}`, {
          method: "PUT",
          body: { domain_name: requireDomainName(newName) },
        }),
      addDomainSkills: async (name, skills) => {
        if (!Array.isArray(skills)) throw invalid("skills");
        return authorized(`/api/admin/domains/${enc(requireDomainName(name))}/skills`, {
          method: "POST",
          body: { skills },
        });
      },
      updateDomainSkill: async (id, changes) =>
        authorized(`/api/admin/domain-skills/${enc(requireUuid(id, "domain skill id"))}`, {
          method: "PUT",
          body: requireObject(changes, "domain skill"),
        }),

      listJobs: async (params) =>
        authorized(`/api/admin/jobs${toQuery(params, ["domain", "include_expired"])}`),
      getJob: async (id) => authorized(`/api/admin/jobs/${enc(requireUuid(id, "job id"))}`),
      createJob: async (payload) =>
        authorized("/api/admin/jobs", { method: "POST", body: requireObject(payload, "job") }),
      updateJob: async (id, changes) =>
        authorized(`/api/admin/jobs/${enc(requireUuid(id, "job id"))}`, {
          method: "PUT",
          body: requireObject(changes, "job"),
        }),

      listUsers: async (params) =>
        authorized(`/api/admin/users${toQuery(params, ["role", "search", "limit", "offset"])}`),
      getUser: async (id) => authorized(`/api/admin/users/${enc(requireUuid(id, "user id"))}`),
      setUserRole: async (id, role) => {
        if (role !== "user" && role !== "admin") throw invalid("role");
        return authorized(`/api/admin/users/${enc(requireUuid(id, "user id"))}/role`, {
          method: "PATCH",
          body: { role },
        });
      },
      deleteUser: async (id) =>
        authorized(`/api/admin/users/${enc(requireUuid(id, "user id"))}`, { method: "DELETE" }),
    },
  };
};

/**
 * IPC channel table: channel -> [group, method]. main.js registers exactly
 * these, and preload.cjs exposes exactly these, so the three stay in sync.
 */
export const ACCOUNT_ADMIN_CHANNELS = Object.freeze({
  "account:get-profile": ["account", "getProfile"],
  "account:update-profile": ["account", "updateProfile"],
  "account:change-password": ["account", "changePassword"],
  "account:request-email-change": ["account", "requestEmailChange"],
  "account:confirm-email-change": ["account", "confirmEmailChange"],
  "account:forgot-password": ["account", "forgotPassword"],
  "account:reset-password": ["account", "resetPassword"],
  "admin:list-templates": ["admin", "listTemplates"],
  "admin:create-template": ["admin", "createTemplate"],
  "admin:update-template": ["admin", "updateTemplate"],
  "admin:list-domains": ["admin", "listDomains"],
  "admin:get-domain": ["admin", "getDomain"],
  "admin:create-domain": ["admin", "createDomain"],
  "admin:rename-domain": ["admin", "renameDomain"],
  "admin:add-domain-skills": ["admin", "addDomainSkills"],
  "admin:update-domain-skill": ["admin", "updateDomainSkill"],
  "admin:list-jobs": ["admin", "listJobs"],
  "admin:get-job": ["admin", "getJob"],
  "admin:create-job": ["admin", "createJob"],
  "admin:update-job": ["admin", "updateJob"],
  "admin:list-users": ["admin", "listUsers"],
  "admin:get-user": ["admin", "getUser"],
  "admin:set-user-role": ["admin", "setUserRole"],
  "admin:delete-user": ["admin", "deleteUser"],
});
