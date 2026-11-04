import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Desktop session storage.
 *
 * The JWT lives on disk only in a form encrypted by the operating system
 * (Electron `safeStorage`: DPAPI on Windows, Keychain on macOS, libsecret on
 * Linux). The renderer never sees this file, and the token itself is never
 * written in plaintext, never logged, and never returned over IPC.
 *
 * The crypto implementation is injected so the behaviour can be tested with
 * `node --test`, where Electron's safeStorage does not exist.
 *
 * @param {object} options
 * @param {string} options.filePath absolute path to the session file
 * @param {{ isAvailable(): boolean, encrypt(value: string): Buffer, decrypt(buffer: Buffer): string }} options.crypto
 * @param {Pick<Console, "warn">} [options.logger]
 */
export const createTokenStore = ({ filePath, crypto, logger = console }) => {
  // Used when the OS provides no encryption: the session then works for this
  // run only. Writing a plaintext token is never an acceptable fallback.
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
    /** Saves a token, returning whether it survived to disk. */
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
        // Owner-only where the filesystem honours it.
        { mode: 0o600 },
      );
      memoryToken = token;
      return { persisted: true };
    },

    /** Returns the decrypted token, or null when there is no usable session. */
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
        // A corrupt file or a token encrypted under another OS user account is
        // treated as "signed out" rather than crashing the app.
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
