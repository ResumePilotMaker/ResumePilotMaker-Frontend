/**
 * Main-process HTTP client.
 *
 * Desktop requests leave from Node, not from the renderer, which is what makes
 * the architecture safe: no CORS relaxation is needed, cookies are irrelevant,
 * and the renderer never learns the API URL or a token.
 *
 * Everything here is dependency-free so the behaviour can be tested with
 * `node --test` against a throwaway local server.
 */

export const DEFAULT_TIMEOUT_MS = 5000;

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

/**
 * Validates and normalises the configured API origin.
 *
 * Only http(s) is accepted, plain http is restricted to loopback (so a
 * packaged build can never talk to a remote server in the clear), and a
 * packaged build must use https.
 *
 * @param {string} raw
 * @param {{ isPackaged?: boolean }} [options]
 * @returns {string} normalised origin, e.g. "https://api.example.com"
 */
export const resolveApiOrigin = (raw, { isPackaged = false } = {}) => {
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`Invalid API URL: ${raw}`);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`API URL must use http or https, got ${parsed.protocol}`);
  }

  if (parsed.protocol === "http:") {
    if (!LOOPBACK_HOSTS.has(parsed.hostname)) {
      throw new Error("Plain http is only allowed for a local API");
    }
    if (isPackaged) {
      throw new Error("A packaged build requires an https API URL");
    }
  }

  // Trailing slashes/paths are dropped: every caller joins a path itself.
  return parsed.origin;
};

/**
 * Requests JSON and turns transport/HTTP failures into one readable message.
 * The renderer receives the message only, never a raw fetch error or a stack.
 *
 * @param {string} url
 * @param {{ timeoutMs?: number, headers?: Record<string,string>, method?: string, body?: string }} [options]
 * @returns {Promise<unknown>}
 */
export const requestJson = async (
  url,
  { timeoutMs = DEFAULT_TIMEOUT_MS, headers, method = "GET", body } = {},
) => {
  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body,
      // AbortSignal.timeout keeps a dead API from hanging the window forever.
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const origin = new URL(url).origin;
    // `cause` keeps the original failure available to the main-process logs,
    // while the message stays clean enough to show through IPC.
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      throw new Error(
        `The API at ${origin} did not respond within ${timeoutMs} ms`,
        { cause: error },
      );
    }
    throw new Error(`Cannot reach the API at ${origin}`, { cause: error });
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message =
      (data && typeof data === "object" && data.message) ||
      `Request failed with status ${response.status}`;
    const error = new Error(message);
    // Mirrors axios' shape loosely so callers can branch on status.
    error.status = response.status;
    throw error;
  }

  return data;
};

/** GET /health on the configured backend. */
export const fetchHealth = async (apiOrigin, options) => {
  const data = await requestJson(`${apiOrigin}/health`, options);
  return {
    status: typeof data?.status === "string" ? data.status : "unknown",
    uptime: Number.isFinite(data?.uptime) ? data.uptime : 0,
  };
};
