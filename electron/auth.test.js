import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createAuthService, validateLoginPayload, validateRegisterPayload } from "./authService.js";
import { createTokenStore } from "./authStore.js";

const silentLogger = { warn() {} };

const fakeCrypto = () => ({
  isAvailable: () => true,
  // Not real encryption, but a reversible transform that is clearly not the
  // plaintext — enough to prove the store never writes the token as-is.
  encrypt: (value) => Buffer.from(`enc:${Buffer.from(value).toString("base64")}`),
  decrypt: (buffer) => {
    const raw = buffer.toString("utf8");
    if (!raw.startsWith("enc:")) throw new Error("bad ciphertext");
    return Buffer.from(raw.slice(4), "base64").toString("utf8");
  },
});

const withTempDir = async (run) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "resumepilot-auth-"));
  try {
    return await run(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
};

test("token store encrypts at rest and reloads across instances", async () => {
  await withTempDir(async (dir) => {
    const filePath = path.join(dir, "session.bin");
    const token = "eyJhbGciOiJIUzI1NiJ9.payload.signature";

    const first = createTokenStore({ filePath, crypto: fakeCrypto(), logger: silentLogger });
    assert.deepEqual(await first.save(token), { persisted: true });
    assert.equal(await first.load(), token);

    const raw = await readFile(filePath, "utf8");
    assert.equal(raw.includes(token), false, "plaintext token must not be on disk");
    assert.equal(JSON.parse(raw).version, 1);

    // A fresh instance represents the next app launch.
    const second = createTokenStore({ filePath, crypto: fakeCrypto(), logger: silentLogger });
    assert.equal(await second.load(), token);

    await second.clear();
    assert.equal(await second.load(), null);
    await assert.rejects(readFile(filePath, "utf8"), /ENOENT/);
  });
});

test("token store keeps the session in memory when OS encryption is unavailable", async () => {
  await withTempDir(async (dir) => {
    const filePath = path.join(dir, "session.bin");
    const crypto = { ...fakeCrypto(), isAvailable: () => false };
    const store = createTokenStore({ filePath, crypto, logger: silentLogger });

    assert.deepEqual(await store.save("token-a"), { persisted: false });
    assert.equal(await store.load(), "token-a");
    await assert.rejects(readFile(filePath, "utf8"), /ENOENT/);

    const nextLaunch = createTokenStore({ filePath, crypto, logger: silentLogger });
    assert.equal(await nextLaunch.load(), null);
  });
});

test("token store ignores corrupt or undecryptable files", async () => {
  await withTempDir(async (dir) => {
    const filePath = path.join(dir, "session.bin");
    const store = createTokenStore({ filePath, crypto: fakeCrypto(), logger: silentLogger });

    await writeFile(filePath, "{ not json", "utf8");
    assert.equal(await store.load(), null);

    await writeFile(filePath, JSON.stringify({ version: 99, token: "x" }), "utf8");
    assert.equal(await store.load(), null);

    const brokenCrypto = {
      ...fakeCrypto(),
      decrypt: () => {
        throw new Error("DPAPI failure");
      },
    };
    await writeFile(filePath, JSON.stringify({ version: 1, token: "enc:abc" }), "utf8");
    const broken = createTokenStore({ filePath, crypto: brokenCrypto, logger: silentLogger });
    assert.equal(await broken.load(), null);
  });
});

const memoryStore = (token = null) => {
  let current = token;
  const calls = [];
  return {
    calls,
    async save(value) {
      calls.push(["save", value]);
      current = value;
      return { persisted: true };
    },
    async load() {
      calls.push(["load"]);
      return current;
    },
    async clear() {
      calls.push(["clear"]);
      current = null;
    },
  };
};

const jsonResponse = (data) => async () => data;

test("login posts credentials, stores the token and never returns it", async () => {
  const store = memoryStore();
  const requests = [];
  const service = createAuthService({
    apiOrigin: "http://localhost:3000",
    requestJson: async (url, options) => {
      requests.push({ url, options });
      return { user: { _id: "u1", name: "Ada" }, token: "jwt-123", message: "User logged in successfully" };
    },
    store,
  });

  const result = await service.login({ email: "  ADA@Example.com ", password: "secret1" });

  assert.deepEqual(result, {
    user: { _id: "u1", name: "Ada" },
    message: "User logged in successfully",
    persisted: true,
  });
  assert.equal("token" in result, false);
  assert.equal(requests[0].url, "http://localhost:3000/api/auth/login");
  assert.deepEqual(JSON.parse(requests[0].options.body), {
    email: "ada@example.com",
    password: "secret1",
  });
  assert.deepEqual(store.calls, [["save", "jwt-123"]]);
});

test("auth payloads are validated before any network call", async () => {
  let calls = 0;
  const service = createAuthService({
    apiOrigin: "http://localhost:3000",
    requestJson: async () => {
      calls += 1;
      return {};
    },
    store: memoryStore(),
  });

  await assert.rejects(service.login({ email: "nope", password: "secret1" }), /Valid email/);
  await assert.rejects(service.login({ email: "a@b.co", password: "" }), /Password is required/);
  await assert.rejects(
    service.register({ name: "  ", email: "a@b.co", password: "secret1" }),
    /Name is required/,
  );
  await assert.rejects(
    service.register({ name: "Ada", email: "a@b.co", password: "123" }),
    /at least 6 characters/,
  );
  assert.equal(calls, 0);
});

test("login fails loudly when the API omits the token", async () => {
  const service = createAuthService({
    apiOrigin: "http://localhost:3000",
    requestJson: jsonResponse({ user: { _id: "u1" } }),
    store: memoryStore(),
  });
  await assert.rejects(service.login({ email: "a@b.co", password: "secret1" }), /session token/);
});

test("getSession returns no user without a stored token", async () => {
  let calls = 0;
  const service = createAuthService({
    apiOrigin: "http://localhost:3000",
    requestJson: async () => {
      calls += 1;
      return {};
    },
    store: memoryStore(null),
  });

  assert.deepEqual(await service.getSession(), { user: null });
  assert.equal(calls, 0);
});

test("getSession presents the stored token as a Bearer header", async () => {
  const requests = [];
  const service = createAuthService({
    apiOrigin: "http://localhost:3000",
    requestJson: async (url, options) => {
      requests.push({ url, options });
      return { user: { _id: "u1", name: "Ada" } };
    },
    store: memoryStore("jwt-123"),
  });

  assert.deepEqual(await service.getSession(), { user: { _id: "u1", name: "Ada" } });
  assert.equal(requests[0].url, "http://localhost:3000/api/auth/me");
  assert.deepEqual(requests[0].options.headers, { Authorization: "Bearer jwt-123" });
});

test("getSession discards a rejected token but keeps other errors visible", async () => {
  const unauthorized = Object.assign(new Error("Invalid or expired token"), { status: 401 });
  const store = memoryStore("expired");
  const service = createAuthService({
    apiOrigin: "http://localhost:3000",
    requestJson: async () => {
      throw unauthorized;
    },
    store,
  });

  assert.deepEqual(await service.getSession(), { user: null });
  assert.deepEqual(store.calls.at(-1), ["clear"]);

  const outage = createAuthService({
    apiOrigin: "http://localhost:3000",
    requestJson: async () => {
      throw Object.assign(new Error("Cannot reach the API"), { status: undefined });
    },
    store: memoryStore("token"),
  });
  await assert.rejects(outage.getSession(), /Cannot reach the API/);
});

test("logout clears the stored token", async () => {
  const store = memoryStore("jwt-123");
  const service = createAuthService({
    apiOrigin: "http://localhost:3000",
    requestJson: jsonResponse({}),
    store,
  });

  assert.deepEqual(await service.logout(), { success: true, message: "Logged out" });
  assert.deepEqual(store.calls, [["clear"]]);
});

test("validators normalise the payload", () => {
  assert.deepEqual(validateLoginPayload({ email: " A@B.CO ", password: "x" }), {
    email: "a@b.co",
    password: "x",
  });
  assert.deepEqual(validateRegisterPayload({ name: " Ada ", email: "A@B.CO", password: "secret1" }), {
    name: "Ada",
    email: "a@b.co",
    password: "secret1",
  });
});
