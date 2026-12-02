
export const DEFAULT_TIMEOUT_MS = 5000;

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

export const resolveApiOrigin = (raw) => {
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`Invalid API URL: ${raw}`);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`API URL must use http or https, got ${parsed.protocol}`);
  }

  if (parsed.protocol === "http:" && !LOOPBACK_HOSTS.has(parsed.hostname)) {
    throw new Error("Plain http is only allowed for a local API");
  }

  return parsed.origin;
};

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
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const origin = new URL(url).origin;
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
    error.status = response.status;
    throw error;
  }

  return data;
};

export const fetchHealth = async (apiOrigin, options) => {
  const data = await requestJson(`${apiOrigin}/health`, options);
  return {
    status: typeof data?.status === "string" ? data.status : "unknown",
    uptime: Number.isFinite(data?.uptime) ? data.uptime : 0,
  };
};
