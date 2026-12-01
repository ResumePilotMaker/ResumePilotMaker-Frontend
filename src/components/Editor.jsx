import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import { ArrowLeft, FileDown, Radar, Save } from "lucide-react";
import { useResume } from "../contex/resumeContext";
import { pdfApi } from "../services/platform";
import ResumeForm from "./editor/ResumeForm";
import ResumePreview from "./editor/ResumePreview";
import TemplatePickerDropdown from "./editor/TemplatePickerDropdown";
import { Button } from "./common/ui";
import { Spinner } from "./common/feedback";
import {
  DEFAULT_TEMPLATE_ID,
  LAYOUT_LABELS,
  TEMPLATES,
  isKnownTemplate,
  normalizeTemplateMeta,
  resolveTemplate,
  resolveTemplateDesign,
} from "../utils/templates";
import {
  computeResumeCompletion,
  createEmptyResume,
  createEmptyRow,
  normalizeResume,
} from "../utils/resume";

const LAYOUT_DISPLAY_OVERRIDE = {
  "china-sales-007": "Banner + Right Rail",
  "china-healthcare-009": "Dark Sidebar 2-Col",
  "china-academic-006": "Scholarly Serif",
  "china-legal-010": "Chambers Rail",
};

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

  const [resume, setResume] = useState(() =>
    createEmptyResume(templateParam || DEFAULT_TEMPLATE_ID),
  );
  const [resumeId, setResumeId] = useState(isNew ? null : id);
  const [isLoading, setIsLoading] = useState(!isNew);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [baseline, setBaseline] = useState(() =>
    isNew
      ? JSON.stringify(createEmptyResume(templateParam || DEFAULT_TEMPLATE_ID))
      : null,
  );

  // Preview UI controls (local, never persisted)
  const [previewZoom, setPreviewZoom] = useState(100); // 85 | 100
  const [showA4Fold, setShowA4Fold] = useState(false);
  const [mobileTab, setMobileTab] = useState("edit"); // "edit" | "preview"

  const templatesRef = useRef(templates);
  useEffect(() => {
    templatesRef.current = templates;
  }, [templates]);

  const warnedRef = useRef(false);
  useEffect(() => {
    if (
      templateParam &&
      templates?.length > 0 &&
      !isKnownTemplate(templateParam, templates) &&
      !warnedRef.current
    ) {
      warnedRef.current = true;
      toast.error("Unknown template — using the default design.");
    }
  }, [templateParam, templates]);

  useEffect(() => {
    if (authchecked && !isAuthenticated) {
      const from = `/editor/${isNew ? "new" : id}${templateParam ? `?template=${templateParam}` : ""}`;
      navigate("/login", { replace: true, state: { from } });
    }
  }, [authchecked, isAuthenticated, navigate, id, isNew, templateParam]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (isNew || !isAuthenticated) return;
      setIsLoading(true);
      const data = await fetchResume(id);
      if (cancelled) return;

      if (!data || Array.isArray(data)) {
        toast.error("Resume not found.");
        navigate("/my-resumes", { replace: true });
        return;
      }
      const normalized = normalizeResume(data);
      const shouldOverrideTemplate =
        Boolean(templateParam) && isKnownTemplate(templateParam, templatesRef.current);
      const withRequestedTemplate = shouldOverrideTemplate
        ? { ...normalized, templateId: templateParam }
        : normalized;
      setResume(withRequestedTemplate);
      setBaseline(JSON.stringify(normalized));
      setSaveError(false);
      setResumeId(data._id);
      setIsLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [id, isNew, isAuthenticated, fetchResume, navigate, templateParam]);

  const isDirty =
    !isLoading && baseline !== null && JSON.stringify(resume) !== baseline;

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
  const design = useMemo(() => resolveTemplateDesign(template), [template]);

  const templateOptions = useMemo(() => {
    const list = templates?.length ? templates : Object.values(TEMPLATES);
    return list.filter((t) => t?.isActive !== false).map(normalizeTemplateMeta);
  }, [templates]);

  const handleFieldChange = useCallback((field, value) => {
    setSaveError(false);
    setResume((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handlePersonalInfoChange = useCallback((field, value) => {
    setSaveError(false);
    setResume((prev) => ({
      ...prev,
      personalInfo: { ...prev.personalInfo, [field]: value },
    }));
  }, []);

  const handleRowChange = useCallback((section, index, field, value) => {
    setSaveError(false);
    setResume((prev) => ({
      ...prev,
      [section]: prev[section].map((row, i) =>
        i === index ? { ...row, [field]: value } : row,
      ),
    }));
  }, []);

  const handleAddRow = useCallback((section) => {
    setSaveError(false);
    setResume((prev) => ({
      ...prev,
      [section]: [...prev[section], createEmptyRow(section)],
    }));
  }, []);

  const handleRemoveRow = useCallback((section, index) => {
    setSaveError(false);
    setResume((prev) => ({
      ...prev,
      [section]: prev[section].filter((_, i) => i !== index),
    }));
  }, []);

  const handleMoveRow = useCallback((section, from, to) => {
    setSaveError(false);
    setResume((prev) => {
      const rows = prev[section];
      if (
        from === to ||
        from < 0 ||
        to < 0 ||
        from >= rows.length ||
        to >= rows.length
      ) {
        return prev;
      }
      const next = [...rows];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return { ...prev, [section]: next };
    });
  }, []);

  const handleTemplateChange = useCallback((nextTemplateId) => {
    setSaveError(false);
    setResume((prev) => ({ ...prev, templateId: nextTemplateId }));
  }, []);

  const handleSave = useCallback(async () => {
    if (isSaving || !isDirty) return;
    setIsSaving(true);
    setSaveError(false);
    try {
      if (resumeId) {
        const updated = await updateResume(resumeId, resume);
        if (!updated || Array.isArray(updated)) {
          throw new Error("Resume could not be saved");
        }
        setBaseline(JSON.stringify(resume));
      } else {
        const created = await createResume(resume);
        if (!created?._id) throw new Error("Resume could not be saved");
        setBaseline(JSON.stringify(resume));
        setResumeId(created._id);
        navigate(`/editor/${created._id}`, { replace: true });
      }
    } catch (error) {
      setSaveError(true);
      toast.error(error?.message || "Failed to save resume");
    } finally {
      setIsSaving(false);
    }
  }, [isSaving, isDirty, resumeId, updateResume, createResume, resume, navigate]);

  // Bind Ctrl+S / Cmd+S once via ref so typing never re-registers the listener.
  const saveRef = useRef(handleSave);
  useEffect(() => {
    saveRef.current = handleSave;
  }, [handleSave]);

  useEffect(() => {
    const handleShortcut = (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "s") {
        return;
      }
      event.preventDefault();
      saveRef.current();
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const completion = useMemo(() => computeResumeCompletion(resume), [resume]);

  const handleAnalyzeCurrent = () => {
    navigate("/career-assistant", {
      state: { resumeId, resume },
    });
  };

  const handleExportPdf = async () => {
    if (!pdfApi.isSupported) {
      const previousTitle = document.title;
      document.title = resume.title || "Resume";
      document.body.classList.add("printing-resume");
      const cleanup = () => {
        document.body.classList.remove("printing-resume");
        document.title = previousTitle;
        window.removeEventListener("afterprint", cleanup);
      };
      window.addEventListener("afterprint", cleanup);
      window.print();
      window.setTimeout(cleanup, 1000);
      return;
    }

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
        <Spinner label="Loading editor..." />
      </div>
    );
  }

  // Derive visual save status strictly from live flags (fixes green Unsaved bug).
  const statusMeta = saveError
    ? { label: "Save failed", dot: "bg-red-500", text: "text-red-600" }
    : isSaving
      ? { label: "Saving...", dot: "bg-brand-500", text: "text-brand-600" }
      : isDirty
        ? { label: "Unsaved changes", dot: "bg-amber-500", text: "text-amber-600" }
        : { label: "Saved", dot: "bg-emerald-500", text: "text-emerald-700" };

  const activeLayoutLabel =
    LAYOUT_DISPLAY_OVERRIDE[template.id] ||
    LAYOUT_LABELS[design.layout] ||
    "A4 Layout";

  return (
    <div className="resume-print-root flex min-h-[calc(100vh-3.5rem)] flex-col bg-slate-50">
      {/* Editor Header Toolbar */}
      <header className="no-print sticky top-14 z-30 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          {/* Left: Back + Editable Title + Live Status */}
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Go back"
              title="Go back"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="min-w-0 flex-1">
              <input
                value={resume.title}
                onChange={(e) => handleFieldChange("title", e.target.value)}
                aria-label="Resume title"
                className="font-display w-full max-w-sm rounded-md border border-transparent px-1.5 py-0.5 text-base font-bold tracking-tight text-slate-900 outline-none transition hover:border-slate-200 focus:border-brand-500 focus:bg-white sm:text-lg"
              />
              <div className="mt-0.5 flex items-center gap-2 px-1.5 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 font-semibold ${statusMeta.text}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`}
                    aria-hidden="true"
                  />
                  {statusMeta.label}
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="tabular-nums text-slate-500">
                  {completion}% complete
                </span>
              </div>
            </div>
          </div>

          {/* Right: Clearly Labeled Resume Style Picker + Analyze Resume + Export PDF + Save */}
          <div className="flex flex-wrap items-center gap-2">
            <TemplatePickerDropdown
              options={templateOptions}
              activeTemplate={template}
              onSelect={handleTemplateChange}
            />

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleAnalyzeCurrent}
              className="border-accent-200 bg-accent-50/70 py-1.5 text-accent-700 hover:border-accent-300 hover:bg-accent-100 hover:text-accent-800"
            >
              <Radar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Analyze Resume</span>
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExportPdf}
              disabled={isExporting}
              title={pdfApi.isSupported ? "Export A4 PDF" : "Print or Save as A4 PDF"}
              className="py-1.5"
            >
              <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isExporting ? "Exporting..." : "Export PDF"}</span>
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={isSaving || !isDirty}
              className="px-4 py-1.5"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isSaving ? "Saving..." : isDirty ? "Save" : "Saved"}</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Mobile Edit | Preview Switcher */}
      <div className="no-print border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
        <div
          role="tablist"
          aria-label="Editor view"
          className="grid grid-cols-2 rounded-lg bg-slate-100 p-0.5 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "edit"}
            onClick={() => setMobileTab("edit")}
            className={`rounded-md py-1.5 font-semibold transition ${
              mobileTab === "edit"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-500"
            }`}
          >
            Edit Content
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "preview"}
            onClick={() => setMobileTab("preview")}
            className={`rounded-md py-1.5 font-semibold transition ${
              mobileTab === "preview"
                ? "bg-white text-brand-600 shadow-2xs"
                : "text-slate-500"
            }`}
          >
            Live Preview
          </button>
        </div>
      </div>

      {/* Main 2-Column Clean Studio Classic Split */}
      <div className="mx-auto grid w-full max-w-[1600px] flex-1 lg:grid-cols-2 print:block">
        {/* Left Column: All 9 Editable Sections */}
        <div
          className={`no-print min-w-0 border-slate-200 p-4 sm:p-5 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:border-r ${
            mobileTab === "edit" ? "block" : "hidden lg:block"
          }`}
        >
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

        {/* Right Column: Live A4 Preview Studio Frame */}
        <div
          className={`resume-print-surface min-w-0 flex-col bg-slate-100/90 lg:sticky lg:top-[7.75rem] lg:flex lg:max-h-[calc(100vh-8rem)] print:block ${
            mobileTab === "preview" ? "flex" : "hidden lg:flex"
          }`}
        >
          {/* Slim Preview Control Bar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/90 bg-white/90 px-4 py-2 text-xs backdrop-blur-xs">
            <span className="inline-flex min-w-0 items-center gap-2 font-semibold text-slate-800">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full border border-slate-300"
                style={{ backgroundColor: design.accent }}
              />
              <span className="truncate">{template.name}</span>
              <span className="hidden font-normal text-slate-400 sm:inline">
                · {activeLayoutLabel}
              </span>
            </span>

            <div className="flex items-center gap-1.5">
              <div
                role="group"
                aria-label="Preview zoom"
                className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 text-[11px]"
              >
                <button
                  type="button"
                  onClick={() => setPreviewZoom(85)}
                  className={`rounded px-2 py-0.5 font-semibold transition ${
                    previewZoom === 85
                      ? "bg-brand-600 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  85%
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewZoom(100)}
                  className={`rounded px-2 py-0.5 font-semibold transition ${
                    previewZoom === 100
                      ? "bg-brand-600 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Fit
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowA4Fold((prev) => !prev)}
                aria-pressed={showA4Fold}
                className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                  showA4Fold
                    ? "border-brand-200 bg-brand-50 text-brand-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                A4 Fold
              </button>
            </div>
          </div>

          {/* Scrollable A4 Sheet Stage */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 print:overflow-visible print:p-0">
            <div
              className="relative mx-auto transition-transform duration-150 print:transform-none"
              style={
                previewZoom === 100
                  ? undefined
                  : {
                      transform: `scale(${previewZoom / 100})`,
                      transformOrigin: "top center",
                    }
              }
            >
              <ResumePreview resume={resume} template={template} />

              {showA4Fold && (
                <div
                  aria-hidden="true"
                  className="no-print pointer-events-none absolute inset-x-0 flex items-center gap-2 px-2"
                  style={{ top: "297mm" }}
                >
                  <span className="flex-1 border-t border-dashed border-brand-500/70" />
                  <span className="rounded-full border border-brand-200 bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold text-brand-600 shadow-2xs">
                    Page 1 · A4 Fold
                  </span>
                  <span className="flex-1 border-t border-dashed border-brand-500/70" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Remounts the editor whenever the target resume or requested template changes.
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
