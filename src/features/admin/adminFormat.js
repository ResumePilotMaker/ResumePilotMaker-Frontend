/** Formatting + derived state shared by the admin screens. */

export const formatDate = (value, options = { year: "numeric", month: "short", day: "numeric" }) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString(undefined, options) : "—";
};

const DAY = 24 * 60 * 60 * 1000;

/** Deadline -> { label, tone } for job status badges. */
export const jobStatus = (deadline, now = Date.now()) => {
  const time = new Date(deadline).getTime();
  if (Number.isNaN(time)) return { label: "No deadline", tone: "slate", expired: false };
  const endOfDay = new Date(time);
  endOfDay.setHours(23, 59, 59, 999);
  const daysLeft = Math.ceil((endOfDay.getTime() - now) / DAY);
  if (daysLeft < 1) return { label: "Expired", tone: "red", expired: true };
  if (daysLeft <= 7) return { label: `Closes in ${daysLeft}d`, tone: "amber", expired: false };
  return { label: "Active", tone: "emerald", expired: false };
};

/** yyyy-mm-dd for <input type="date">. */
export const toDateInput = (value) => {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const PROFICIENCY_LEVELS = ["High", "Medium", "Low"];
export const LEVEL_TONES = { High: "red", Medium: "amber", Low: "blue" };
export const LEVEL_WEIGHTS = { High: 3, Medium: 2, Low: 1 };
export const WORK_MODES = ["On-site", "Hybrid", "Remote"];
export const TEMPLATE_CATEGORIES = ["Corporate", "Executive", "Tech", "Creative"];

/** "Modern Tech Pro" -> "modern-tech-pro" (matches the API slug rule). */
export const slugify = (text) =>
  String(text)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
