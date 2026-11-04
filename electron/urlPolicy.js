/**
 * Trusted-URL policy for the Electron shell.
 *
 * Kept in its own module (rather than inline in main.js) because it is the
 * single decision that gates both IPC access and navigation. Extracting it
 * makes the rule directly testable with `node --test` instead of only by
 * poking a running window.
 */

/** Drops the fragment and query so hash-routed desktop URLs still match. */
const withoutFragment = (raw) => {
  const parsed = new URL(raw);
  parsed.hash = "";
  parsed.search = "";
  return parsed.href;
};

/**
 * Builds the predicate used by `will-navigate` and the IPC sender check.
 *
 * @param {object} options
 * @param {string[]} options.appFileUrls  Exact file:// URLs this app may show.
 * @param {string|null} options.devOrigin Vite dev-server origin, or null when
 *   the dev server must not be trusted (production / dist mode).
 * @returns {(rawUrl: string | undefined) => boolean}
 */
export const createUrlPolicy = ({ appFileUrls = [], devOrigin = null } = {}) => {
  const trustedFiles = new Set(appFileUrls);

  return (rawUrl) => {
    if (!rawUrl) return false;

    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return false;
    }

    if (parsed.protocol === "file:") {
      // A different .html file still lives on file://, so compare the whole
      // path rather than trusting the protocol.
      return trustedFiles.has(withoutFragment(rawUrl));
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }

    // Exact origin match: a different port, or 127.0.0.1 instead of localhost,
    // is a different origin and therefore untrusted.
    return Boolean(devOrigin) && parsed.origin === devOrigin;
  };
};
