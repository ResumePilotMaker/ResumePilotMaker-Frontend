import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  ACCOUNT_ADMIN_CHANNELS,
  createAccountAdminService,
} from "./accountAdminService.js";

const UUID = "2f8c1c1e-aaaa-4bbb-8ccc-1234567890ab";
const TOKEN = "a".repeat(64);

const setup = ({ token = "jwt-123", response = { success: true } } = {}) => {
  const requests = [];
  const saved = [];
  const service = createAccountAdminService({
    apiOrigin: "http://localhost:3000",
    store: {
      load: async () => token,
      save: async (value) => {
        saved.push(value);
        return { persisted: true };
      },
    },
    requestJson: async (url, options = {}) => {
      requests.push({ url, options, body: options.body ? JSON.parse(options.body) : undefined });
      return typeof response === "function" ? response(url) : response;
    },
  });
  return { service, requests, saved };
};

test("every channel maps to a real service method", () => {
  const { service } = setup();
  for (const [channel, [group, method]] of Object.entries(ACCOUNT_ADMIN_CHANNELS)) {
    assert.equal(typeof service[group]?.[method], "function", `${channel} -> ${group}.${method}`);
  }
});

test("preload exposes exactly the channels main registers", async () => {
  const preload = await readFile(new URL("./preload.cjs", import.meta.url), "utf8");
  const exposed = new Set(
    [...preload.matchAll(/ipcRenderer\.invoke\("((?:account|admin):[a-z-]+)"/g)].map((m) => m[1]),
  );
  assert.deepEqual([...exposed].sort(), Object.keys(ACCOUNT_ADMIN_CHANNELS).sort());
});

test("main.js registers the channel table", async () => {
  const main = await readFile(new URL("./main.js", import.meta.url), "utf8");
  assert.match(main, /Object\.entries\(ACCOUNT_ADMIN_CHANNELS\)/);
  assert.match(main, /assertTrustedFrame\(event\);\s*return accountAdmin\[group\]\[method\]/);
});

test("authorized calls require a stored token", async () => {
  const { service, requests } = setup({ token: null });
  await assert.rejects(service.account.getProfile(), (error) => error.status === 401);
  await assert.rejects(service.admin.listUsers(), (error) => error.status === 401);
  assert.equal(requests.length, 0);
});

test("profile and admin calls attach the Bearer token and JSON body", async () => {
  const { service, requests } = setup();
  await service.account.updateProfile({ name: "Jane" });
  assert.equal(requests[0].url, "http://localhost:3000/api/users/me");
  assert.equal(requests[0].options.method, "PUT");
  assert.equal(requests[0].options.headers.Authorization, "Bearer jwt-123");
  assert.equal(requests[0].options.headers["Content-Type"], "application/json");
  assert.deepEqual(requests[0].body, { name: "Jane" });

  await service.admin.setUserRole(UUID, "admin");
  assert.equal(requests[1].url, `http://localhost:3000/api/admin/users/${UUID}/role`);
  assert.equal(requests[1].options.method, "PATCH");
  assert.deepEqual(requests[1].body, { role: "admin" });

  await service.admin.deleteUser(UUID);
  assert.equal(requests[2].options.method, "DELETE");
  assert.equal(requests[2].options.body, undefined);
});

test("password change stores the new token in main and never returns it", async () => {
  const { service, saved } = setup({
    response: { success: true, token: "new-jwt", message: "Password changed" },
  });
  const result = await service.account.changePassword({
    current_password: "old-pass",
    new_password: "new-pass1",
  });
  assert.deepEqual(saved, ["new-jwt"]);
  assert.equal(result.token, undefined);
  assert.equal(result.message, "Password changed");
});

test("public flows send no Authorization header", async () => {
  const { service, requests } = setup();
  await service.account.forgotPassword("me@example.com");
  await service.account.resetPassword({ token: TOKEN, new_password: "secret12" });
  await service.account.confirmEmailChange(TOKEN);
  for (const request of requests) {
    assert.equal(request.options.headers.Authorization, undefined);
  }
  assert.equal(requests[0].url, "http://localhost:3000/api/auth/password/forgot");
  assert.equal(requests[1].url, "http://localhost:3000/api/auth/password/reset");
  assert.equal(requests[2].url, "http://localhost:3000/api/users/email/confirm");
});

test("domain names are URL-encoded path segments", async () => {
  const { service, requests } = setup();
  await service.admin.getDomain("Human Resources (HR)");
  await service.admin.addDomainSkills("Data & Analytics", [{ skill_name: "dbt" }]);
  assert.equal(requests[0].url, "http://localhost:3000/api/admin/domains/Human%20Resources%20(HR)");
  assert.equal(requests[1].url, "http://localhost:3000/api/admin/domains/Data%20%26%20Analytics/skills");
});

test("filters only forward allow-listed keys", async () => {
  const { service, requests } = setup();
  await service.admin.listUsers({ role: "admin", search: "jo", limit: 20, offset: 0, evil: "x" });
  await service.admin.listJobs({ domain: "Finance", include_expired: false, path: "../" });
  assert.equal(requests[0].url, "http://localhost:3000/api/admin/users?role=admin&search=jo&limit=20&offset=0");
  assert.equal(requests[1].url, "http://localhost:3000/api/admin/jobs?domain=Finance&include_expired=false");
});

test("malformed input is rejected before any request", async () => {
  const { service, requests } = setup();
  await assert.rejects(service.admin.deleteUser("../../auth/me"), /Invalid user id/);
  await assert.rejects(service.admin.getJob("not-a-uuid"), /Invalid job id/);
  await assert.rejects(service.admin.updateTemplate("../x", {}), /Invalid template id/);
  await assert.rejects(service.admin.setUserRole(UUID, "super_admin"), /Invalid role/);
  await assert.rejects(service.admin.getDomain(""), /Invalid domain name/);
  await assert.rejects(service.account.confirmEmailChange("short"), /Invalid token/);
  await assert.rejects(service.account.updateProfile(["array"]), /Invalid profile/);
  await assert.rejects(service.admin.listUsers({ search: { $ne: 1 } }), /Invalid filter search/);
  await assert.rejects(
    service.admin.createTemplate({ id: "x", name: "y", description: "z".repeat(120_000) }),
    /too large/,
  );
  assert.equal(requests.length, 0);
});
