/**
 * Main-process PDF export.
 *
 * The renderer never touches the file system: it sends the resume draft and
 * receives a plain result ({ canceled, filePath, bytes }). This module owns
 * everything that can be tested without Electron - filename safety, the
 * one-shot job store the hidden print window reads from, and the save/render/
 * write sequence - while `renderPdf` and `chooseSavePath` are injected by
 * main.js because only it can open a BrowserWindow or a native dialog.
 */

import { randomUUID } from "node:crypto";
import path from "node:path";

// A resume document is text only; anything near this size is a programming
// error or an attempt to push junk through IPC.
export const MAX_PDF_PAYLOAD_BYTES = 512_000;

// Control characters (including NUL) are illegal in a path on every platform;
// the Unicode property keeps them out of a hand-written escape range.
const CONTROL_CHARS = /\p{Cc}/gu;
const ILLEGAL_FILENAME_CHARS = /[<>:"/\\|?*]/g;
// Windows refuses to create these names even with an extension ("CON.pdf").
const WINDOWS_RESERVED_NAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
const MAX_FILENAME_STEM = 100;

/**
 * Turns a resume title into a file name the OS will actually accept.
 *
 * @param {unknown} title
 * @param {string} [fallback] used when the title is empty or only punctuation
 * @returns {string} e.g. "Senior Engineer - Alibaba.pdf"
 */
export const sanitizePdfFilename = (title, fallback = "resume") => {
  const cleaned = String(title ?? "")
    .replace(CONTROL_CHARS, " ")
    .replace(ILLEGAL_FILENAME_CHARS, " ")
    .replace(/\s+/g, " ")
    .trim()
    // Leading dots hide the file; trailing dots and spaces are stripped by
    // Windows itself, which silently changes the name after the fact.
    .replace(/^[.\s]+/, "")
    .replace(/[.\s]+$/, "");

  // `slice` may leave a trailing space or dot behind; trim again afterwards.
  let stem = cleaned
    .slice(0, MAX_FILENAME_STEM)
    .replace(/[.\s]+$/, "")
    .trim();

  if (!stem) stem = fallback;
  if (WINDOWS_RESERVED_NAMES.test(stem)) stem = `${stem}-resume`;

  return `${stem}.pdf`;
};

/**
 * The save dialog is a suggestion, not a guarantee: a user may delete the
 * ".pdf" suffix or type a name without one. Chromium's PDF viewer and every
 * OS association rely on the extension, so it is always re-added.
 *
 * @param {string} filePath
 * @returns {string}
 */
export const ensurePdfExtension = (filePath) =>
  /\.pdf$/i.test(filePath) ? filePath : `${filePath}.pdf`;

/**
 * Holds the draft between "user clicked Export" and "hidden window rendered
 * it". Jobs are one-shot-ish, short lived, and capped so a renderer cannot
 * pin memory by exporting repeatedly.
 *
 * @param {{ now?: () => number, ttlMs?: number, maxJobs?: number }} [options]
 */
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
    /**
     * @param {object} resume
     * @param {object|null} [template] styling resolved by the editor
     * @returns {string} job id used in the print URL
     */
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

    /** Exposed for tests and diagnostics; prunes expired jobs first. */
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
    // Circular structures cannot cross IPC anyway; reject instead of leaking
    // a cryptic "Converting circular structure to JSON" to the toast.
    throw new Error("Invalid resume payload");
  }
  if (Buffer.byteLength(body) > MAX_PDF_PAYLOAD_BYTES) {
    throw new Error("Resume payload is too large");
  }

  return { resume, template };
};

/**
 * @param {object} options
 * @param {ReturnType<typeof createPrintJobStore>} options.jobs
 * @param {(job: { jobId: string, resume: object, template: object|null }) => Promise<Uint8Array>} options.renderPdf
 * @param {(request: { filename: string, parentWindow?: object }) => Promise<string|null>} options.chooseSavePath
 * @param {(filePath: string, data: Uint8Array) => Promise<void>} options.writeFile
 */
const basenameOf = (filePath) =>
  String(filePath).includes("\\")
    ? path.win32.basename(filePath)
    : path.basename(filePath);

export const createPdfService = ({ jobs, renderPdf, chooseSavePath, writeFile }) => ({
  /**
   * Saves the given draft as an A4 PDF. The dialog is shown before rendering,
   * so cancelling costs nothing and a slow render never holds an empty dialog.
   *
   * @param {unknown} payload `{ resume, template }`
   * @param {{ parentWindow?: object }} [options]
   */
  async exportPdf(payload, { parentWindow } = {}) {
    const { resume, template } = requireResume(payload);
    const filename = sanitizePdfFilename(resume.title);

    // The job must exist before the dialog opens: the save dialog is modal and
    // only after it closes do we render, but keeping one code path avoids two
    // slightly different lifetimes for the draft.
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
