
import fs from "node:fs";

export const DEFAULT_API_URL = "http://localhost:3000";
export const CONFIG_FILE_NAME = "config.json";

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
