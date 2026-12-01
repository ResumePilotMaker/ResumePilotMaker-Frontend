import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { printApi } from "../services/platform";
import { normalizeResume } from "../utils/resume";
import { resolveTemplate } from "../utils/templates";
import ResumePreview from "./editor/ResumePreview";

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

  useEffect(() => {
    if (state.status !== "ready") return undefined;
    let cancelled = false;

    const announce = async () => {
      await Promise.resolve(document.fonts?.ready).catch(() => undefined);
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      if (!cancelled) {
        await printApi.ready(id);
      }
    };

    announce().catch(() => {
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
