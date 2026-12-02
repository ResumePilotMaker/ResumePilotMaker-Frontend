
import { randomUUID } from "node:crypto";
import path from "node:path";

export const MAX_PDF_PAYLOAD_BYTES = 512_000;

const CONTROL_CHARS = /\p{Cc}/gu;
const ILLEGAL_FILENAME_CHARS = /[<>:"/\\|?*]/g;
const WINDOWS_RESERVED_NAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
const MAX_FILENAME_STEM = 100;

export const sanitizePdfFilename = (title, fallback = "resume") => {
  const cleaned = String(title ?? "")
    .replace(CONTROL_CHARS, " ")
    .replace(ILLEGAL_FILENAME_CHARS, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[.\s]+/, "")
    .replace(/[.\s]+$/, "");

  let stem = cleaned
    .slice(0, MAX_FILENAME_STEM)
    .replace(/[.\s]+$/, "")
    .trim();

  if (!stem) stem = fallback;
  if (WINDOWS_RESERVED_NAMES.test(stem)) stem = `${stem}-resume`;

  return `${stem}.pdf`;
};

export const ensurePdfExtension = (filePath) =>
  /\.pdf$/i.test(filePath) ? filePath : `${filePath}.pdf`;

export const createPrintJobStore = ({
  now = () => Date.now(),
  ttlMs = 60_000,
  maxJobs = 5,
} = {}) => {
  const jobs = new Map();

  const prune = () => {
    for (const [jobId, job] of jobs) {
      if (now() - job.createdAt > ttlMs) jobs.delete(jobId);
    }
  };

  return {
    create(resume, template = null) {
      prune();
      if (jobs.size >= maxJobs) {
        throw new Error("Too many PDF exports are in progress");
      }
      const jobId = randomUUID();
      jobs.set(jobId, { jobId, resume, template, createdAt: now() });
      return jobId;
    },

    get(jobId) {
      prune();
      const job = jobs.get(jobId);
      return job ? { jobId: job.jobId, resume: job.resume, template: job.template } : null;
    },

    remove(jobId) {
      jobs.delete(jobId);
    },

    size() {
      prune();
      return jobs.size;
    },
  };
};

const requireResume = (payload) => {
  const resume = payload?.resume ?? payload;
  if (!resume || typeof resume !== "object" || Array.isArray(resume)) {
    throw new Error("Invalid resume payload");
  }

  const template = payload?.template ?? null;
  if (template !== null && (typeof template !== "object" || Array.isArray(template))) {
    throw new Error("Invalid template payload");
  }

  let body;
  try {
    body = JSON.stringify({ resume, template });
  } catch {
    throw new Error("Invalid resume payload");
  }
  if (Buffer.byteLength(body) > MAX_PDF_PAYLOAD_BYTES) {
    throw new Error("Resume payload is too large");
  }

  return { resume, template };
};

const basenameOf = (filePath) =>
  String(filePath).includes("\\")
    ? path.win32.basename(filePath)
    : path.basename(filePath);

export const createPdfService = ({ jobs, renderPdf, chooseSavePath, writeFile }) => ({
  async exportPdf(payload, { parentWindow } = {}) {
    const { resume, template } = requireResume(payload);
    const filename = sanitizePdfFilename(resume.title);

    const jobId = jobs.create(resume, template);

    try {
      const chosen = await chooseSavePath({ filename, parentWindow });
      if (!chosen) {
        return { canceled: true };
      }

      const filePath = ensurePdfExtension(chosen);
      const pdf = await renderPdf({ jobId, resume, template });
      const bytes = pdf?.byteLength ?? pdf?.length ?? 0;
      if (!bytes) {
        throw new Error("The PDF renderer returned an empty document");
      }

      await writeFile(filePath, pdf);

      return {
        canceled: false,
        filePath,
        fileName: basenameOf(filePath),
        bytes,
      };
    } finally {
      jobs.remove(jobId);
    }
  },
});
