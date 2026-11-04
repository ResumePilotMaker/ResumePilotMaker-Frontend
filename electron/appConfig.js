/**
 * Where a packaged app learns which backend to talk to.
 *
 * A packaged build cannot read a developer's shell environment, so the API URL
 * has to come from somewhere durable. Resolution order, first match wins:
 *
 *   1. `RESUMEPILOT_API_URL`  - CI, portable builds, support overrides
 *   2. `<userData>/config.json` `{ "apiUrl": "https://..." }` - per install
 *   3. `http://localhost:3000` - matches the backend in this repository
 *
 * The file is deliberately plain JSON in the OS app-data directory: no secrets
 * live there (only a URL), so it needs no encryption and is easy to edit.
 */

import fs from "node:fs";

export const DEFAULT_API_URL = "http://localhost:3000";
export const CONFIG_FILE_NAME = "config.json";

/**
 * Reads `apiUrl` from a JSON config file.
 *
 * @param {string} filePath
 * @returns {string|null} null when the file or the key is absent
 * @throws when the file exists but cannot be understood - silently falling back
 *   would hide a typo behind "cannot reach the API" much later.
 */
export const readApiUrlFromConfig = (filePath) => {
  let text;
  try {
    text = fs.readFileSync(filePath, "utf8");
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw new Error(`Could not read ${CONFIG_FILE_NAME}: ${error.message}`, {
      cause: error,
    });
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(`${CONFIG_FILE_NAME} is not valid JSON`);
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`${CONFIG_FILE_NAME} must contain a JSON object`);
  }

  const { apiUrl } = parsed;
  if (apiUrl === undefined) return null;
  if (typeof apiUrl !== "string" || !apiUrl.trim()) {
    throw new Error(`${CONFIG_FILE_NAME}: "apiUrl" must be a non-empty string`);
  }

  return apiUrl.trim();
};

/**
 * @param {object} options
 * @param {Record<string, string | undefined>} options.env
 * @param {string} options.configPath  absolute path to `<userData>/config.json`
 * @param {(filePath: string) => string|null} [options.readConfig] injectable for tests
 * @returns {{ apiUrl: string, source: "env" | "config" | "default" }}
 */
export const resolveConfiguredApiUrl = ({
  env,
  configPath,
  readConfig = readApiUrlFromConfig,
}) => {
  const fromEnv = env?.RESUMEPILOT_API_URL?.trim();
  if (fromEnv) {
    return { apiUrl: fromEnv, source: "env" };
  }

  const fromFile = readConfig(configPath);
  if (fromFile) {
    return { apiUrl: fromFile, source: "config" };
  }

  return { apiUrl: DEFAULT_API_URL, source: "default" };
};
