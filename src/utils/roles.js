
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

export const ASSIGNABLE_ROLES = Object.freeze([ROLES.USER, ROLES.ADMIN]);

export const initials = (name = "") =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "?";
