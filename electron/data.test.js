import assert from "node:assert/strict";
import test from "node:test";
import { createDataService } from "./dataService.js";

const setup = ({ token = "jwt-123" } = {}) => {
  const requests = [];
  const service = createDataService({
    apiOrigin: "http://localhost:3000",
    store: {
      load: async () => token,
    },
    requestJson: async (url, options = {}) => {
      requests.push({ url, options });
      return { success: true, stub: true };
    },
  });
  return { service, requests };
};

test("templates are fetched without an Authorization header", async () => {
  const { service, requests } = setup({ token: null });

  assert.deepEqual(await service.templates.list(), { success: true, stub: true });
  assert.equal(requests[0].url, "http://localhost:3000/api/templates");
  assert.equal(requests[0].options.headers, undefined);

  await service.templates.get("china-tech-002");
  assert.equal(requests[1].url, "http://localhost:3000/api/templates/china-tech-002");
});

test("resume requests require a stored token", async () => {
  const { service, requests } = setup({ token: null });

  await assert.rejects(service.resumes.list(), (error) => {
    assert.equal(error.message, "Not authenticated");
    assert.equal(error.status, 401);
    return true;
  });
  assert.equal(requests.length, 0);
});

test("resume list and get attach the Bearer token", async () => {
  const { service, requests } = setup();

  await service.resumes.list();
  await service.resumes.get("2f8c1c1e-aaaa-bbbb-cccc-1234567890ab");

  assert.equal(requests[0].url, "http://localhost:3000/api/resumes");
  assert.equal(requests[0].options.headers.Authorization, "Bearer jwt-123");
  assert.equal(
    requests[1].url,
    "http://localhost:3000/api/resumes/2f8c1c1e-aaaa-bbbb-cccc-1234567890ab",
  );
});

test("create and update send JSON with the expected method and body", async () => {
  const { service, requests } = setup();
  const payload = { title: "My Resume", templateId: "china-tech-002" };

  await service.resumes.create(payload);
  await service.resumes.update("resume-1", payload);

  assert.equal(requests[0].options.method, "POST");
  assert.equal(requests[0].url, "http://localhost:3000/api/resumes");
  assert.deepEqual(JSON.parse(requests[0].options.body), payload);
  assert.equal(requests[0].options.headers["Content-Type"], "application/json");
  assert.equal(requests[0].options.headers.Authorization, "Bearer jwt-123");

  assert.equal(requests[1].options.method, "PUT");
  assert.equal(requests[1].url, "http://localhost:3000/api/resumes/resume-1");
});

test("remove issues a DELETE for the id", async () => {
  const { service, requests } = setup();
  await service.resumes.remove("resume-1");
  assert.equal(requests[0].options.method, "DELETE");
  assert.equal(requests[0].url, "http://localhost:3000/api/resumes/resume-1");
});

test("malformed ids are rejected before any request", async () => {
  const { service, requests } = setup();

  await assert.rejects(service.resumes.get("../../etc/passwd"), /Invalid resume id/);
  await assert.rejects(service.resumes.get(""), /Invalid resume id/);
  await assert.rejects(service.resumes.update("a".repeat(65), {}), /Invalid resume id/);
  await assert.rejects(service.resumes.remove(42), /Invalid resume id/);
  await assert.rejects(service.templates.get("../secret"), /Invalid template id/);
  assert.equal(requests.length, 0);
});

test("resume payloads must be objects and stay under the body limit", async () => {
  const { service, requests } = setup();

  await assert.rejects(service.resumes.create(null), /Invalid resume payload/);
  await assert.rejects(service.resumes.create([]), /Invalid resume payload/);
  await assert.rejects(service.resumes.create("title"), /Invalid resume payload/);
  await assert.rejects(
    service.resumes.create({ summary: "x".repeat(100_001) }),
    /too large/,
  );
  assert.equal(requests.length, 0);
});

test("career jobs, analyse, and analyseFile forward domain and file payloads", async () => {
  const { service, requests } = setup();

  await service.career.jobs({ domain: "Data & Analytics", q: "Python" });
  assert.equal(
    requests[0].url,
    "http://localhost:3000/api/career/jobs?domain=Data+%26+Analytics&q=Python",
  );

  await service.career.analyse({ summary: "Pandas, SQL", __domain: "Data & Analytics" });
  assert.equal(requests[1].url, "http://localhost:3000/api/career/analyse");
  assert.deepEqual(JSON.parse(requests[1].options.body), {
    resume: { summary: "Pandas, SQL" },
    domain: "Data & Analytics",
  });

  await service.career.analyseFile({
    name: "cv.pdf",
    type: "",
    bytes: new Uint8Array([0x25, 0x50, 0x44, 0x46]),
    domain: "Finance",
  });
  assert.equal(requests[2].url, "http://localhost:3000/api/career/analyse-file");
  assert.equal(requests[2].options.method, "POST");
  assert.ok(requests[2].options.body instanceof FormData);
  assert.equal(requests[2].options.body.get("domain"), "Finance");
});
