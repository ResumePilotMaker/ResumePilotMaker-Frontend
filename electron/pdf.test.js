import assert from "node:assert/strict";
import test from "node:test";
import {
  createPdfService,
  createPrintJobStore,
  ensurePdfExtension,
  sanitizePdfFilename,
} from "./pdfService.js";

const sampleResume = {
  title: "Senior Engineer: Alibaba | 2026",
  templateId: "china-tech-002",
  personalInfo: { fullname: "Ada Lovelace" },
};

const setup = ({ chosenPath = "C:\\Users\\me\\Documents\\resume.pdf", pdf, writeError } = {}) => {
  const calls = { chose: [], rendered: [], written: [] };
  const jobs = createPrintJobStore();

  const service = createPdfService({
    jobs,
    chooseSavePath: async (request) => {
      calls.chose.push(request);
      return chosenPath;
    },
    renderPdf: async (job) => {
      calls.rendered.push(job);
      return pdf ?? new Uint8Array([0x25, 0x50, 0x44, 0x46]); // "%PDF"
    },
    writeFile: async (filePath, data) => {
      if (writeError) throw writeError;
      calls.written.push({ filePath, data });
    },
  });

  return { service, calls, jobs };
};

test("sanitizes a title into a safe file name", () => {
  assert.equal(
    sanitizePdfFilename("Senior Engineer: Alibaba | 2026"),
    "Senior Engineer Alibaba 2026.pdf",
  );
  // Path separators must never survive: they would nest the save outside the
  // directory the user picked.
  assert.equal(sanitizePdfFilename("../../etc/passwd"), "etc passwd.pdf");
  assert.equal(sanitizePdfFilename('a<b>c:d"e/f\\g|h?i*j'), "a b c d e f g h i j.pdf");
});

test("falls back for empty titles and protects reserved names", () => {
  assert.equal(sanitizePdfFilename(""), "resume.pdf");
  assert.equal(sanitizePdfFilename("   "), "resume.pdf");
  assert.equal(sanitizePdfFilename(undefined), "resume.pdf");
  assert.equal(sanitizePdfFilename("My Resume..."), "My Resume.pdf");
  assert.equal(sanitizePdfFilename("CON"), "CON-resume.pdf");
  assert.equal(sanitizePdfFilename("lpt1"), "lpt1-resume.pdf");
});

test("caps the stem length and keeps unicode", () => {
  const long = sanitizePdfFilename("x".repeat(300));
  assert.equal(long, `${"x".repeat(100)}.pdf`);
  assert.equal(sanitizePdfFilename("রিজিউম"), "রিজিউম.pdf");
});

test("only appends the .pdf extension when it is missing", () => {
  assert.equal(ensurePdfExtension("C:\\a\\b.pdf"), "C:\\a\\b.pdf");
  assert.equal(ensurePdfExtension("C:\\a\\b.PDF"), "C:\\a\\b.PDF");
  assert.equal(ensurePdfExtension("C:\\a\\b"), "C:\\a\\b.pdf");
});

test("jobs are readable once and expire on their own", () => {
  let now = 1000;
  const jobs = createPrintJobStore({ now: () => now, ttlMs: 500 });

  const jobId = jobs.create({ title: "A" }, { id: "china-tech-002" });
  assert.equal(jobs.get(jobId).resume.title, "A");
  assert.equal(jobs.get(jobId).template.id, "china-tech-002");
  assert.equal(jobs.get("unknown"), null);

  now += 501;
  assert.equal(jobs.get(jobId), null);
  assert.equal(jobs.size(), 0);
});

test("the job store refuses an unbounded queue", () => {
  const jobs = createPrintJobStore({ maxJobs: 2 });
  jobs.create({ title: "A" });
  jobs.create({ title: "B" });
  assert.throws(() => jobs.create({ title: "C" }), /Too many PDF exports/);
});

test("writes the rendered PDF to the chosen path", async () => {
  const { service, calls, jobs } = setup({
    chosenPath: "C:\\Users\\me\\Documents\\Senior Engineer Alibaba 2026.pdf",
  });

  const result = await service.exportPdf({ resume: sampleResume }, {});
  const body = new Uint8Array([0x25, 0x50, 0x44, 0x46]);

  assert.deepEqual(calls.chose[0].filename, "Senior Engineer Alibaba 2026.pdf");
  assert.equal(calls.rendered.length, 1);
  assert.equal(calls.rendered[0].resume.personalInfo.fullname, "Ada Lovelace");
  assert.deepEqual(calls.written[0], {
    filePath: "C:\\Users\\me\\Documents\\Senior Engineer Alibaba 2026.pdf",
    data: body,
  });
  assert.deepEqual(result, {
    canceled: false,
    filePath: "C:\\Users\\me\\Documents\\Senior Engineer Alibaba 2026.pdf",
    fileName: "Senior Engineer Alibaba 2026.pdf",
    bytes: 4,
  });
  // Finished jobs must not linger: the draft is user data kept in memory.
  assert.equal(jobs.size(), 0);
});

test("passes the editor's resolved template to the print window", async () => {
  const { service, calls } = setup();
  const template = { id: "china-tech-002", name: "Tech", styling: { canvas: "bg-white" } };

  await service.exportPdf({ resume: sampleResume, template });
  assert.deepEqual(calls.rendered[0].template, template);
});

test("cancelling before rendering writes nothing", async () => {
  const { service, calls, jobs } = setup({ chosenPath: null });

  assert.deepEqual(await service.exportPdf({ resume: sampleResume }), { canceled: true });
  assert.equal(calls.rendered.length, 0);
  assert.equal(calls.written.length, 0);
  assert.equal(jobs.size(), 0);
});

test("adds the missing extension to whatever the dialog returned", async () => {
  const { service, calls } = setup({ chosenPath: "C:\\Users\\me\\Desktop\\my resume" });

  const result = await service.exportPdf({ resume: sampleResume });
  assert.equal(calls.written[0].filePath, "C:\\Users\\me\\Desktop\\my resume.pdf");
  assert.equal(result.fileName, "my resume.pdf");
});

test("rejects malformed or oversized payloads before touching the disk", async () => {
  const { service, calls } = setup();

  await assert.rejects(service.exportPdf(null), /Invalid resume payload/);
  await assert.rejects(service.exportPdf("nope"), /Invalid resume payload/);
  await assert.rejects(service.exportPdf({ resume: [] }), /Invalid resume payload/);
  await assert.rejects(
    service.exportPdf({ resume: sampleResume, template: "flat" }),
    /Invalid template payload/,
  );
  await assert.rejects(
    service.exportPdf({ resume: { title: "big", summary: "x".repeat(600_000) } }),
    /too large/,
  );

  assert.equal(calls.chose.length, 0);
  assert.equal(calls.written.length, 0);
});

test("a failed render leaves no job behind and writes no file", async () => {
  const calls = { written: 0, chosen: 0 };
  const jobs = createPrintJobStore();
  const service = createPdfService({
    jobs,
    chooseSavePath: async () => {
      calls.chosen += 1;
      return "C:\\out\\resume.pdf";
    },
    renderPdf: async () => {
      throw new Error("Timed out while preparing the PDF");
    },
    writeFile: async () => {
      calls.written += 1;
    },
  });

  await assert.rejects(service.exportPdf({ resume: sampleResume }), /Timed out/);
  assert.equal(calls.chosen, 1);
  assert.equal(calls.written, 0);
  assert.equal(jobs.size(), 0);
});

test("an empty render is treated as a failure", async () => {
  const { service, calls } = setup({ pdf: new Uint8Array(0) });

  await assert.rejects(service.exportPdf({ resume: sampleResume }), /empty document/);
  assert.equal(calls.written.length, 0);
});
