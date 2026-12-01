import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export const createTokenStore = ({ filePath, crypto, logger = console }) => {
  let memoryToken = null;
  let warnedAboutMemoryOnly = false;

  const canPersist = () => Boolean(crypto?.isAvailable?.());

  const warnMemoryOnly = () => {
    if (warnedAboutMemoryOnly) return;
    warnedAboutMemoryOnly = true;
    logger.warn(
      "OS encryption is unavailable; the desktop session will not persist across restarts.",
    );
  };

  return {
    async save(token) {
      if (!canPersist()) {
        memoryToken = token;
        warnMemoryOnly();
        return { persisted: false };
      }

      const encrypted = await crypto.encrypt(token);
      await mkdir(path.dirname(filePath), { recursive: true });
      await writeFile(
        filePath,
        JSON.stringify({ version: 1, token: encrypted.toString("base64") }),
        { mode: 0o600 },
      );
      memoryToken = token;
      return { persisted: true };
    },

    async load() {
      if (!canPersist()) {
        return memoryToken;
      }

      let raw;
      try {
        raw = await readFile(filePath, "utf8");
      } catch (error) {
        if (error?.code === "ENOENT") return null;
        logger.warn("Could not read the desktop session file:", error?.message);
        return null;
      }

      try {
        const parsed = JSON.parse(raw);
        if (parsed?.version !== 1 || typeof parsed.token !== "string") {
          return null;
        }
        return crypto.decrypt(Buffer.from(parsed.token, "base64"));
      } catch (error) {
        logger.warn("Could not decrypt the desktop session; ignoring it:", error?.message);
        return null;
      }
    },

    async clear() {
      memoryToken = null;
      await rm(filePath, { force: true });
    },
  };
};
