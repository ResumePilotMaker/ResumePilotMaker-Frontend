import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  DEFAULT_API_URL,
  readApiUrlFromConfig,
  resolveConfiguredApiUrl,
} from "./appConfig.js";

const configPath = path.join(os.tmpdir(), "resumepilot-config-test.json");

const withConfig = (contents) => {
  fs.writeFileSync(configPath, contents);
  try {
    return readApiUrlFromConfig(configPath);
  } finally {
    fs.rmSync(configPath, { force: true });
  }
};

test("a missing config file is not an error", () => {
  assert.equal(readApiUrlFromConfig(configPath), null);
});

test("reads and trims apiUrl", () => {
  assert.equal(withConfig('{ "apiUrl": "  https://api.example.com  " }'), "https://api.example.com");
  assert.equal(withConfig('{ "other": true }'), null);
});

test("rejects malformed config instead of silently using the default", () => {
  assert.throws(() => withConfig("{ not json"), /not valid JSON/);
  assert.throws(() => withConfig("[]"), /must contain a JSON object/);
  assert.throws(() => withConfig('{ "apiUrl": "" }'), /non-empty string/);
  assert.throws(() => withConfig('{ "apiUrl": 42 }'), /non-empty string/);
});

test("environment wins over the config file", () => {
  const resolved = resolveConfiguredApiUrl({
    env: { RESUMEPILOT_API_URL: "https://env.example.com" },
    configPath,
    readConfig: () => "https://file.example.com",
  });

  assert.deepEqual(resolved, { apiUrl: "https://env.example.com", source: "env" });
});

test("the config file is used when the environment is empty", () => {
  const resolved = resolveConfiguredApiUrl({
    env: {},
    configPath,
    readConfig: () => "https://file.example.com",
  });

  assert.deepEqual(resolved, { apiUrl: "https://file.example.com", source: "config" });
});

test("falls back to the local backend", () => {
  const resolved = resolveConfiguredApiUrl({
    env: { RESUMEPILOT_API_URL: "  " },
    configPath,
    readConfig: () => null,
  });

  assert.deepEqual(resolved, { apiUrl: DEFAULT_API_URL, source: "default" });
});

test("the bundled default is the loopback backend", () => {
  assert.equal(DEFAULT_API_URL, "http://localhost:3000");
});
