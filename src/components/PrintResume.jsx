import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { printApi } from "../services/platform";
import { normalizeResume } from "../utils/resume";
import { resolveTemplate } from "../utils/templates";
import ResumePreview from "./editor/ResumePreview";

// `@page` cannot be scoped to a subtree, so it is injected only while the print
// route is mounted. Doing it here instead of in index.css keeps the browser's
// normal Ctrl+P on every other page exactly as it was.
const A4_PAGE_RULE = "@page { size: A4; margin: 0 }";

const useA4PageRule = () => {
  useEffect(() => {
    const style = document.createElement("style");
    style.dataset.resumePrint = "a4";
    style.textContent = A4_PAGE_RULE;
    document.head.append(style);
    return () => style.remove();
  }, []);
};

/**
 * The page a hidden Electron window loads to produce a PDF.
 *
 * It renders nothing but the resume itself - no navbar, no editor chrome - and
 * takes its content from the main-process job store, so it needs no auth, no
 * API call, and no resume id. The same route opened in a browser simply says
 * that export is desktop-only.
 */
const PrintResume = () => {
  const { id } = useParams();
  const [state, setState] = useState({ status: "loading" });
  useA4PageRule();

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const job = await printApi.getJob(id);
        if (cancelled) return;

        const resume = normalizeResume(job.resume);
        const template = resolveTemplate(
          resume.templateId,
          job.template ? [job.template] : [],
        );

        document.title = resume.title || "Resume";
        setState({ status: "ready", resume, template });
      } catch (error) {
        if (!cancelled) {
          setState({
            status: "error",
            message: error?.message || "Could not load this print job",
          });
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Rendering is measured, not guessed: wait for the webfonts and two paint
  // frames before telling main the page is final. Only then does it call
  // printToPDF, which is what stops a half-laid-out first page.
  useEffect(() => {
    if (state.status !== "ready") return undefined;
    let cancelled = false;

    const announce = async () => {
      try {
        await document.fonts?.ready;
      } catch {
        // A failed font load must not block the export; the fallback stack is
        // already part of the layout.
      }
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      if (!cancelled) {
        await printApi.ready(id);
      }
    };

    announce().catch(() => {
      // Main times the wait out and surfaces a readable message; nothing useful
      // can be shown in a window the user never sees.
    });

    return () => {
      cancelled = true;
    };
  }, [state.status, id]);

  if (state.status === "error") {
    return (
      <div className="p-8 text-sm text-slate-600">{state.message}</div>
    );
  }

  if (state.status !== "ready") {
    return <div className="h-24" />;
  }

  return (
    <div className="print-page">
      <div className="a4-page">
        <ResumePreview resume={state.resume} template={state.template} />
      </div>
    </div>
  );
};

export default PrintResume;
