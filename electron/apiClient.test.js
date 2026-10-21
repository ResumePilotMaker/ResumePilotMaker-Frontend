import assert from "node:assert/strict";
import http from "node:http";
import test from "node:test";
import { fetchHealth, requestJson, resolveApiOrigin } from "./apiClient.js";

const startServer = async (handler) => {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return {
    origin: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
};

test("resolveApiOrigin normalises and validates the configured URL", () => {
  assert.equal(resolveApiOrigin("http://localhost:3000/"), "http://localhost:3000");
  assert.equal(
    resolveApiOrigin("https://api.example.com/api/"),
    "https://api.example.com",
  );
  assert.equal(resolveApiOrigin("http://127.0.0.1:3000"), "http://127.0.0.1:3000");
});

test("resolveApiOrigin rejects unsafe origins", () => {
  assert.throws(() => resolveApiOrigin("ftp://localhost:3000"), /http or https/);
  assert.throws(() => resolveApiOrigin("http://192.168.0.10:3000"), /local API/);
  assert.throws(() => resolveApiOrigin("http://api.example.com"), /local API/);
  assert.throws(() => resolveApiOrigin("not a url"), /Invalid API URL/);
});

// Loopback traffic never leaves the machine, so a locally hosted backend stays
// reachable from a packaged build. Remote hosts are still https-only.
test("plain http stays allowed for loopback only", () => {
  for (const origin of ["http://localhost:3000", "http://127.0.0.1:3000", "http://[::1]:3000"]) {
    assert.equal(resolveApiOrigin(origin), origin);
  }
  assert.throws(() => resolveApiOrigin("http://10.0.0.5:3000"), /local API/);
});

test("requestJson returns parsed JSON for a healthy response", async () => {
  const server = await startServer((req, res) => {
    assert.equal(req.url, "/health");
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok", uptime: 12.5 }));
  });
  try {
    assert.deepEqual(await requestJson(`${server.origin}/health`), {
      status: "ok",
      uptime: 12.5,
    });
  } finally {
    await server.close();
  }
});

test("fetchHealth normalises a partial health payload", async () => {
  const server = await startServer((_req, res) => {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "degraded" }));
  });
  try {
    assert.deepEqual(await fetchHealth(server.origin), {
      status: "degraded",
      uptime: 0,
    });
  } finally {
    await server.close();
  }
});

test("requestJson surfaces the API's own error message and status", async () => {
  const server = await startServer((_req, res) => {
    res.writeHead(503, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ message: "Database unavailable" }));
  });
  try {
    await assert.rejects(requestJson(`${server.origin}/health`), (error) => {
      assert.equal(error.message, "Database unavailable");
      assert.equal(error.status, 503);
      return true;
    });
  } finally {
    await server.close();
  }
});

test("requestJson reports a timeout instead of hanging", async () => {
  const server = await startServer((_req, res) => {
    setTimeout(() => {
      res.writeHead(200).end("{}");
    }, 200);
  });
  try {
    await assert.rejects(
      requestJson(`${server.origin}/health`, { timeoutMs: 25 }),
      /did not respond within 25 ms/,
    );
  } finally {
    await server.close();
  }
});

test("requestJson reports an unreachable API without leaking stack details", async () => {
  const server = await startServer((_req, res) => res.end("{}"));
  const { origin } = server;
  await server.close();

  await assert.rejects(requestJson(`${origin}/health`), (error) => {
    assert.equal(error.message, `Cannot reach the API at ${origin}`);
    return true;
  });
});
