import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import { FaSave, FaArrowLeft, FaPalette, FaFilePdf } from "react-icons/fa";
import { useResume } from "../contex/resumeContext";
import { pdfApi } from "../services/platform";
import ResumeForm from "./editor/ResumeForm";
import ResumePreview from "./editor/ResumePreview";
import {
  DEFAULT_TEMPLATE_ID,
  TEMPLATES,
  isKnownTemplate,
  resolveTemplate,
} from "../utils/templates";
import { createEmptyResume, createEmptyRow, normalizeResume } from "../utils/resume";

const EditorContent = ({ id, templateParam, isNew }) => {
  const navigate = useNavigate();
  const {
    templates,
    isAuthenticated,
    authchecked,
    fetchResume,
    createResume,
    updateResume,
  } = useResume();

  // Draft lives here rather than in context so keystrokes re-render only the
  // editor, and an abandoned draft never leaks into the rest of the app.
  const [resume, setResume] = useState(() =>
    createEmptyResume(templateParam || DEFAULT_TEMPLATE_ID),
  );
  const [resumeId, setResumeId] = useState(isNew ? null : id);
  const [isLoading, setIsLoading] = useState(!isNew);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [saveState, setSaveState] = useState("saved");
  const [baseline, setBaseline] = useState(() =>
    isNew ? JSON.stringify(createEmptyResume(templateParam || DEFAULT_TEMPLATE_ID)) : null,
  );

  // Warn once per bad id. Doing this in render would fire on every keystroke.
  const warnedRef = useRef(false);
  useEffect(() => {
    if (isNew && templateParam && !isKnownTemplate(templateParam, templates) && !warnedRef.current) {
      warnedRef.current = true;
      toast.error("Unknown template — using the default design.");
    }
  }, [isNew, templateParam, templates]);

  // Guard the route. `authchecked` prevents redirecting a signed-in user during
  // the initial /auth/me round trip, which would otherwise bounce them on
  // refresh. The full URL is preserved so login can return here.
  useEffect(() => {
    if (authchecked && !isAuthenticated) {
      const from = `/editor/${isNew ? "new" : id}${templateParam ? `?template=${templateParam}` : ""}`;
      navigate("/login", { replace: true, state: { from } });
    }
  }, [authchecked, isAuthenticated, navigate, id, isNew, templateParam]);

  // Load an existing resume. New drafts skip the request entirely.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (isNew || !isAuthenticated) return;
      setIsLoading(true);
      const data = await fetchResume(id);
      if (cancelled) return;

      // fetchResume resolves to [] when the request fails or 404s.
      if (!data || Array.isArray(data)) {
        toast.error("Resume not found.");
        navigate("/my-resumes", { replace: true });
        return;
      }
      // The saved templateId wins, so reopening restores the chosen design.
      const normalized = normalizeResume(data, templateParam);
      setResume(normalized);
      setBaseline(JSON.stringify(normalized));
      setResumeId(data._id);
      setIsLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [id, isNew, isAuthenticated, fetchResume, navigate, templateParam]);

  const isDirty =
    !isLoading &&
    baseline !== null &&
    JSON.stringify(resume) !== baseline;

  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (!isDirty) return;
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const template = useMemo(
    () => resolveTemplate(resume.templateId, templates),
    [resume.templateId, templates],
  );

  const templateOptions = useMemo(() => {
    const list = templates?.length ? templates : Object.values(TEMPLATES);
    return list.filter((t) => t?.isActive !== false);
  }, [templates]);

  // All mutators use the functional form of setState so they never depend on
  // `resume`; that keeps their identity stable and stops the memoised form and
  // preview from re-rendering unnecessarily.
  const handleFieldChange = useCallback((field, value) => {
    setResume((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handlePersonalInfoChange = useCallback((field, value) => {
    setResume((prev) => ({
      ...prev,
      personalInfo: { ...prev.personalInfo, [field]: value },
    }));
  }, []);

  const handleRowChange = useCallback((section, index, field, value) => {
    setResume((prev) => ({
      ...prev,
      [section]: prev[section].map((row, i) =>
        i === index ? { ...row, [field]: value } : row,
      ),
    }));
  }, []);

  const handleAddRow = useCallback((section) => {
    setResume((prev) => ({
      ...prev,
      [section]: [...prev[section], createEmptyRow(section)],
    }));
  }, []);

  const handleRemoveRow = useCallback((section, index) => {
    setResume((prev) => ({
      ...prev,
      [section]: prev[section].filter((_, i) => i !== index),
    }));
  }, []);

  // Moves one row to a new position. Splice order matters: remove first, then
  // insert, so dragging downwards does not land one slot short.
  const handleMoveRow = useCallback((section, from, to) => {
    setResume((prev) => {
      const rows = prev[section];
      if (from === to || from < 0 || to < 0 || from >= rows.length || to >= rows.length) {
        return prev;
      }
      const next = [...rows];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return { ...prev, [section]: next };
    });
  }, []);

  // Switching templates only ever touches templateId — content is untouched.
  const handleTemplateChange = useCallback((nextTemplateId) => {
    setResume((prev) => ({ ...prev, templateId: nextTemplateId }));
  }, []);

  const handleSave = async () => {
    if (isSaving || !isDirty) return;
    setIsSaving(true);
    setSaveState("saving");
    try {
      // templateId travels with the payload, so the design is persisted
      // alongside the content.
      if (resumeId) {
        const updated = await updateResume(resumeId, resume);
        if (!updated || Array.isArray(updated)) {
          throw new Error("Resume could not be saved");
        }
        setBaseline(JSON.stringify(resume));
        setSaveState("saved");
      } else {
        const created = await createResume(resume);
        if (!created?._id) throw new Error("Resume could not be saved");
        setBaseline(JSON.stringify(resume));
        setSaveState("saved");
        setResumeId(created._id);
        // Swap the URL to the real id so a refresh reloads the saved resume
        // instead of silently starting a second empty draft.
        navigate(`/editor/${created._id}`, { replace: true });
      }
    } catch (error) {
      setSaveState("error");
      toast.error(error?.message || "Failed to save resume");
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    const handleShortcut = (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "s") {
        return;
      }
      event.preventDefault();
      handleSave();
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  });

  const completion = useMemo(() => {
    const checks = [
      resume.personalInfo.fullname,
      resume.personalInfo.email,
      resume.personalInfo.role,
      resume.summary,
      resume.skills,
      resume.experiences.length > 0,
      resume.education.length > 0,
    ];
    return Math.round(
      (checks.filter((value) => Boolean(String(value).trim())).length / checks.length) *
        100,
    );
  }, [resume]);

  // Exports exactly what is on screen, unsaved edits included: the draft goes
  // to the main process, which renders it in a hidden window and writes the
  // file after the save dialog. Nothing is sent to the API.
  const handleExportPdf = async () => {
    setIsExporting(true);
    try {
      const result = await pdfApi.exportResume(resume, template);
      if (result?.canceled) {
        toast("PDF export canceled");
      } else {
        toast.success(`PDF saved: ${result?.fileName ?? "resume.pdf"}`);
      }
    } catch (error) {
      toast.error(error?.message || "Failed to export PDF");
    } finally {
      setIsExporting(false);
    }
  };

  if (!authchecked || isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="mt-4 text-slate-600">Loading editor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            aria-label="Go back"
          >
            <FaArrowLeft />
          </button>
          <div className="min-w-0">
          <input
            value={resume.title}
            onChange={(e) => handleFieldChange("title", e.target.value)}
            className="max-w-full rounded-lg border border-transparent px-2 py-1 text-xl font-black tracking-tight text-slate-900 outline-none transition hover:border-slate-200 focus:border-blue-500 sm:text-2xl"
            aria-label="Resume title"
          />
          <div className="flex items-center gap-2 px-2 text-xs">
            <span
              className={
                saveState === "error"
                  ? "text-red-600"
                  : saveState === "unsaved"
                    ? "text-amber-600"
                    : saveState === "saving"
                      ? "text-blue-600"
                      : "text-emerald-600"
              }
            >
              {saveState === "error"
                ? "Save failed"
                : isSaving
                  ? "Saving..."
                  : isDirty
                    ? "Unsaved changes"
                    : "All changes saved"}
            </span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-500">{completion}% complete</span>
          </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <FaPalette className="text-blue-600" />
            <select
              value={resume.templateId}
              onChange={(e) => handleTemplateChange(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            >
              {templateOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          {/* Desktop only: the browser has no way to write a PDF without a
              separate print dialog, and the web flow stays as it was. */}
          {pdfApi.isSupported && (
            <button
              onClick={handleExportPdf}
              disabled={isExporting}
              className="flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FaFilePdf className="text-red-600" />
              {isExporting ? "Exporting..." : "Export PDF"}
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={isSaving || !isDirty}
            className="flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FaSave />
            {isSaving ? "Saving..." : isDirty ? "Save" : "Saved"}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto lg:pr-2">
          <ResumeForm
            resume={resume}
            onFieldChange={handleFieldChange}
            onPersonalInfoChange={handlePersonalInfoChange}
            onRowChange={handleRowChange}
            onAddRow={handleAddRow}
            onRemoveRow={handleRemoveRow}
            onMoveRow={handleMoveRow}
          />
        </div>

        <div className="lg:sticky lg:top-6 lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto">
          <ResumePreview resume={resume} template={template} />
        </div>
      </div>
    </div>
  );
};

/**
 * Remounts the editor whenever the target resume or the requested template
 * changes. Keying here resets the draft declaratively; the alternative -
 * syncing state from an effect - causes an extra cascading render and would
 * silently clobber edits made before the URL changed.
 */
const Editor = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const templateParam = searchParams.get("template");
  const isNew = !id || id === "new";

  return (
    <EditorContent
      key={`${id || "new"}:${templateParam || ""}`}
      id={id}
      templateParam={templateParam}
      isNew={isNew}
    />
  );
};

export default Editor;
