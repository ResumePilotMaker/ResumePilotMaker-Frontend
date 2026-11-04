import assert from "node:assert/strict";
import test from "node:test";
import { createUrlPolicy } from "./urlPolicy.js";

const DIST_INDEX = "file:///C:/app/dist-desktop/index.html";
const SHELL = "file:///C:/app/electron/shell.html";

const policy = createUrlPolicy({
  appFileUrls: [DIST_INDEX, SHELL],
  devOrigin: "http://localhost:5173",
});

test("trusts the exact dev-server origin, including SPA routes", () => {
  assert.equal(policy("http://localhost:5173/"), true);
  assert.equal(policy("http://localhost:5173/templates"), true);
  assert.equal(policy("http://localhost:5173/editor/abc?template=x"), true);
});

test("rejects a different dev-server origin", () => {
  assert.equal(policy("http://127.0.0.1:5173/"), false);
  assert.equal(policy("http://localhost:5174/"), false);
  assert.equal(policy("https://localhost:5173/"), false);
  assert.equal(policy("http://localhost:5173.evil.test/"), false);
});

test("rejects remote pages", () => {
  assert.equal(policy("https://example.com/"), false);
  assert.equal(policy("http://example.com/"), false);
});

test("trusts only the known local pages and ignores their hash", () => {
  assert.equal(policy(DIST_INDEX), true);
  assert.equal(policy(`${DIST_INDEX}#/editor/123`), true);
  assert.equal(policy(SHELL), true);
});

test("rejects other local files and non-http protocols", () => {
  assert.equal(policy("file:///C:/app/dist-desktop/../secrets.html"), false);
  assert.equal(policy("file:///C:/Windows/System32/drivers/etc/hosts"), false);
  assert.equal(policy("javascript:alert(1)"), false);
  assert.equal(policy("data:text/html,<h1>hi</h1>"), false);
  assert.equal(policy(undefined), false);
  assert.equal(policy(""), false);
  assert.equal(policy("not a url"), false);
});

test("trusts no http origin when the dev server is disabled", () => {
  const productionPolicy = createUrlPolicy({ appFileUrls: [DIST_INDEX] });
  assert.equal(productionPolicy("http://localhost:5173/"), false);
  assert.equal(productionPolicy(DIST_INDEX), true);
});
