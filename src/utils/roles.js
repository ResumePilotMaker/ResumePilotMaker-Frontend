/**
 * Role & permission policy for the UI.
 *
 * Mirrors the backend rules (the server is still the authority: hiding a
 * button is UX, not security). Components and route guards ask
 * `can(user, PERMISSIONS.X)` instead of comparing role strings, so a change in
 * who may do what is a one-line edit here.
 */

export const ROLES = Object.freeze({
  USER: "user",
  ADMIN: "admin",
  SUPER_ADMIN: "super_admin",
});

export const ROLE_LABELS = Object.freeze({
  [ROLES.USER]: "User",
  [ROLES.ADMIN]: "Admin",
  [ROLES.SUPER_ADMIN]: "Super admin",
});

/** Badge tone per role (see Badge in components/common/feedback). */
export const ROLE_TONES = Object.freeze({
  [ROLES.USER]: "slate",
  [ROLES.ADMIN]: "indigo",
  [ROLES.SUPER_ADMIN]: "amber",
});

export const PERMISSIONS = Object.freeze({
  ADMIN_CONSOLE: "admin.console",
  MANAGE_TEMPLATES: "templates.manage",
  MANAGE_DOMAINS: "domains.manage",
  MANAGE_JOBS: "jobs.manage",
  MANAGE_USERS: "users.manage",
});

const ADMINS = [ROLES.ADMIN, ROLES.SUPER_ADMIN];

const POLICY = Object.freeze({
  [PERMISSIONS.ADMIN_CONSOLE]: ADMINS,
  [PERMISSIONS.MANAGE_TEMPLATES]: ADMINS,
  [PERMISSIONS.MANAGE_DOMAINS]: ADMINS,
  [PERMISSIONS.MANAGE_JOBS]: ADMINS,
  [PERMISSIONS.MANAGE_USERS]: [ROLES.SUPER_ADMIN],
});

export const getRole = (user) => user?.role || ROLES.USER;

export const can = (user, permission) =>
  Boolean(user) && (POLICY[permission] || []).includes(getRole(user));

export const isSuperAdmin = (user) => getRole(user) === ROLES.SUPER_ADMIN;

/** Roles a super admin may assign through the API. */
export const ASSIGNABLE_ROLES = Object.freeze([ROLES.USER, ROLES.ADMIN]);

/** "Jane Doe" -> "JD" for avatars. */
export const initials = (name = "") =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "?";
