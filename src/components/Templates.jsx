import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Eye,
  FileText,
  Layers,
  Search,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { useResume } from "../contex/resumeContext";
import {
  LAYOUT_LABELS,
  TEMPLATES,
  normalizeTemplateMeta,
  resolveTemplateDesign,
} from "../utils/templates";
import {
  CV_STYLE_FILTERS,
  getSampleResumeForTemplate,
  getTemplateStyles,
  hasSubstantialResumeContent,
} from "../utils/templateSamples";
import { normalizeResume } from "../utils/resume";
import ResumePreview from "./editor/ResumePreview";
import ScaledResumePreview from "./templates/ScaledResumePreview";
import { Button, Card } from "./common/ui";
import { Modal } from "./common/Modal";
import { Spinner } from "./common/feedback";

const capitalize = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : "";

const LAYOUT_DISPLAY_OVERRIDE = {
  "china-sales-007": "Banner + Right Rail",
  "china-healthcare-009": "Dark Sidebar 2-Col",
  "china-academic-006": "Scholarly Serif",
  "china-legal-010": "Chambers Rail",
};

const getLayoutDisplayLabel = (template, design) =>
  LAYOUT_DISPLAY_OVERRIDE[template?.id] ||
  LAYOUT_LABELS[design.layout] ||
  "A4 Layout";

const buildUserPreviewResume = (selectedResume, user) => {
  if (selectedResume) {
    const normalized = normalizeResume(selectedResume);
    return {
      ...normalized,
      personalInfo: {
        ...normalized.personalInfo,
        fullname: normalized.personalInfo.fullname || user?.name || "Your Name",
        role: normalized.personalInfo.role || "Professional Title",
        email: normalized.personalInfo.email || user?.email || "",
        phone: normalized.personalInfo.phone || user?.phone || "",
        location: normalized.personalInfo.location || user?.location || "",
      },
    };
  }

  return {
    title: user?.name ? `${user.name}'s Profile` : "My Profile",
    personalInfo: {
      fullname: user?.name || "Your Name",
      role: "Professional Title",
      email: user?.email || "",
      phone: user?.phone || "",
      location: user?.location || "",
      website: "",
    },
    summary: user?.bio || "",
    experiences: [],
    education: [],
    skills: "",
    projects: [],
    certifications: [],
    languages: [],
    customSections: [],
  };
};

const Templates = () => {
  const navigate = useNavigate();
  const { templates, resumes, user, isAuthenticated, loading } = useResume();

  const [activeStyle, setActiveStyle] = useState("All");
  const [activeLayout, setActiveLayout] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const [previewMode, setPreviewMode] = useState("sample");
  const [selectedResumeId, setSelectedResumeId] = useState("auto");

  const templateList = useMemo(
    () =>
      (templates.length ? templates : Object.values(TEMPLATES))
        .filter((t) => t?.isActive !== false)
        .map(normalizeTemplateMeta),
    [templates],
  );

  const activeUserResume = useMemo(() => {
    if (!Array.isArray(resumes) || resumes.length === 0) return null;
    if (selectedResumeId === "profile") return null;
    if (selectedResumeId !== "auto") {
      return resumes.find((r) => r._id === selectedResumeId) || resumes[0];
    }
    return resumes.find(hasSubstantialResumeContent) || resumes[0];
  }, [resumes, selectedResumeId]);

  const userResumeHasContent = useMemo(
    () => hasSubstantialResumeContent(activeUserResume),
    [activeUserResume],
  );

  const layoutTypes = useMemo(
    () => [
      "All",
      ...new Set(
        templateList.map((template) => resolveTemplateDesign(template).layout),
      ),
    ],
    [templateList],
  );

  const searchFilteredTemplates = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return templateList;
    return templateList.filter((template) => {
      const design = resolveTemplateDesign(template);
      const { primaryStyle, styles } = getTemplateStyles(template);
      return [
        template.name,
        template.category,
        template.layoutStyle,
        getLayoutDisplayLabel(template, design),
        LAYOUT_LABELS[design.layout],
        design.fontHeading,
        design.fontBody,
        template.description,
        primaryStyle,
        ...styles,
        ...(template.tags || []),
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [searchTerm, templateList]);

  const layoutAndSearchTemplates = useMemo(
    () =>
      searchFilteredTemplates.filter(
        (template) =>
          activeLayout === "All" ||
          resolveTemplateDesign(template).layout === activeLayout,
      ),
    [activeLayout, searchFilteredTemplates],
  );

  const styleAndSearchTemplates = useMemo(
    () =>
      searchFilteredTemplates.filter(
        (template) =>
          activeStyle === "All" ||
          getTemplateStyles(template).primaryStyle === activeStyle,
      ),
    [activeStyle, searchFilteredTemplates],
  );

  const totalStyleCounts = useMemo(() => {
    const counts = { All: templateList.length };
    for (const style of CV_STYLE_FILTERS) {
      if (style === "All") continue;
      counts[style] = templateList.filter(
        (t) => getTemplateStyles(t).primaryStyle === style,
      ).length;
    }
    return counts;
  }, [templateList]);

  const styleCounts = useMemo(() => {
    const counts = { All: layoutAndSearchTemplates.length };
    for (const style of CV_STYLE_FILTERS) {
      if (style === "All") continue;
      counts[style] = layoutAndSearchTemplates.filter(
        (t) => getTemplateStyles(t).primaryStyle === style,
      ).length;
    }
    return counts;
  }, [layoutAndSearchTemplates]);

  const layoutCounts = useMemo(() => {
    const counts = { All: styleAndSearchTemplates.length };
    for (const layout of layoutTypes) {
      if (layout === "All") continue;
      counts[layout] = styleAndSearchTemplates.filter(
        (t) => resolveTemplateDesign(t).layout === layout,
      ).length;
    }
    return counts;
  }, [layoutTypes, styleAndSearchTemplates]);

  const filteredTemplates = useMemo(
    () =>
      layoutAndSearchTemplates
        .filter(
          (template) =>
            activeStyle === "All" ||
            getTemplateStyles(template).primaryStyle === activeStyle,
        )
        .sort((a, b) => (b.popularity || 0) - (a.popularity || 0)),
    [activeStyle, layoutAndSearchTemplates],
  );

  const getPreviewResumeFor = (template) => {
    if (previewMode === "user" && isAuthenticated) {
      return buildUserPreviewResume(activeUserResume, user);
    }
    return getSampleResumeForTemplate(template);
  };

  const handleSelectTemplate = (templateId) => {
    const target = `/editor/new?template=${encodeURIComponent(templateId)}`;
    if (isAuthenticated) navigate(target);
    else navigate("/login", { state: { from: target } });
  };

  const handleApplyToExistingResume = (resumeId, templateId) => {
    if (!resumeId) return;
    navigate(
      `/editor/${encodeURIComponent(resumeId)}?template=${encodeURIComponent(templateId)}`,
    );
  };

  const resetFilters = () => {
    setActiveStyle("All");
    setActiveLayout("All");
    setSearchTerm("");
  };

  if (loading && templates.length === 0) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner label="Loading templates..." />
      </div>
    );
  }

  const selectedDesign = selectedTemplate
    ? resolveTemplateDesign(selectedTemplate)
    : null;
  const selectedStyleMeta = selectedTemplate
    ? getTemplateStyles(selectedTemplate)
    : null;
  const isSampleMode = previewMode === "sample" || !isAuthenticated;

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Resume Templates
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Compare realistic sample resumes across Professional, Modern, Minimal, Creative,
            Academic, Executive, and ATS-Friendly layouts before you write.
          </p>
        </div>

        <p className="shrink-0 text-xs font-medium text-slate-500">
          Showing{" "}
          <strong className="font-semibold text-slate-900">
            {filteredTemplates.length}
          </strong>{" "}
          of {templateList.length} template{templateList.length === 1 ? "" : "s"}
        </p>
      </header>

      <section
        aria-label="Template filters and preview mode"
        className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by role, style, font, or tag (e.g. Academic, ATS, Minimal)..."
              aria-label="Search templates"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-10 pr-9 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="Clear template search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-600">
            <SlidersHorizontal
              className="h-3.5 w-3.5 shrink-0 text-slate-400"
              aria-hidden="true"
            />
            <span className="shrink-0 text-slate-500">Layout:</span>
            <select
              value={activeLayout}
              onChange={(e) => setActiveLayout(e.target.value)}
              aria-label="Filter by layout structure"
              className="min-w-0 flex-1 bg-transparent font-semibold text-slate-900 outline-none"
            >
              <option value="All">All layouts ({layoutCounts.All ?? 0})</option>
              {layoutTypes
                .filter((l) => l !== "All")
                .map((layout) => (
                  <option key={layout} value={layout}>
                    {LAYOUT_LABELS[layout] || layout} ({layoutCounts[layout] ?? 0})
                  </option>
                ))}
            </select>
          </label>

          {isAuthenticated && (
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Preview data source"
                className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => setPreviewMode("sample")}
                  aria-pressed={isSampleMode}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition ${
                    isSampleMode
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                  Template Samples
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("user")}
                  aria-pressed={!isSampleMode}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition ${
                    !isSampleMode
                      ? "bg-white text-emerald-700 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  My Resume
                </button>
              </div>

              {!isSampleMode && resumes.length > 0 && (
                <select
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                  aria-label="Select which saved resume to preview"
                  className="max-w-44 truncate rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-xs font-semibold text-emerald-900 outline-none focus:border-emerald-500"
                >
                  <option value="auto">
                    {activeUserResume?.title || "Latest Resume"}
                  </option>
                  {resumes
                    .filter((r) => r._id !== activeUserResume?._id)
                    .map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.title || "Untitled Resume"}
                      </option>
                    ))}
                  <option value="profile">Account Profile ({user?.name})</option>
                </select>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter by resume style"
          >
            {CV_STYLE_FILTERS.map((style) => {
              const totalCount = totalStyleCounts[style] ?? 0;
              const count = styleCounts[style] ?? 0;
              const isSelected = activeStyle === style;
              if (style !== "All" && totalCount === 0 && !isSelected) return null;
              return (
                <button
                  type="button"
                  key={style}
                  onClick={() => setActiveStyle(style)}
                  aria-pressed={isSelected}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    isSelected
                      ? "bg-brand-600 text-white shadow-2xs"
                      : count === 0
                        ? "bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                  }`}
                >
                  <span>{style}</span>
                  <span
                    className={`rounded px-1.5 py-0.2 text-[10.5px] tabular-nums ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : count === 0
                          ? "bg-white/80 text-slate-400"
                          : "bg-white text-slate-500"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
          {isSampleMode ? (
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2
                className="h-3.5 w-3.5 shrink-0 text-brand-600"
                aria-hidden="true"
              />
              <span>
                <strong className="font-semibold text-slate-800">
                  Sample preview only
                </strong>{" "}
                — realistic role data is shown so you can judge each layout. Selecting a
                template opens a clean blank resume.
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2
                className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>
                Live previewing with{" "}
                <strong className="font-semibold text-slate-800">
                  &ldquo;{activeUserResume?.title || `${user?.name}'s Profile`}&rdquo;
                </strong>
                {!userResumeHasContent && (
                  <>
                    {" "}
                    — this draft has few sections filled.{" "}
                    <button
                      type="button"
                      onClick={() => setPreviewMode("sample")}
                      className="font-semibold text-brand-600 underline hover:text-brand-700"
                    >
                      View filled samples
                    </button>
                  </>
                )}
              </span>
            </span>
          )}
        </div>
      </section>

      {filteredTemplates.length === 0 ? (
        <Card className="px-6 py-16 text-center">
          <p className="text-base font-bold text-slate-900">
            No templates match those filters
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try a different search keyword or reset the style and layout filters.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={resetFilters}
            className="mt-4"
          >
            Reset filters
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTemplates.map((template) => {
            const design = resolveTemplateDesign(template);
            const layoutLabel = getLayoutDisplayLabel(template, design);
            const { primaryStyle } = getTemplateStyles(template);
            const previewResume = getPreviewResumeFor(template);

            return (
              <Card
                key={template.id}
                className="group flex min-w-0 flex-col justify-between overflow-hidden transition hover:border-brand-300 hover:shadow-md"
              >
                <div>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedTemplate(template)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedTemplate(template);
                      }
                    }}
                    aria-label={`Preview ${template.name}`}
                    className="relative cursor-pointer border-b border-slate-100 bg-slate-100 p-4 focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-brand-500/20"
                  >
                    {isSampleMode && (
                      <span className="pointer-events-none absolute right-6 top-6 z-10 rounded-full border border-slate-200/90 bg-white/95 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 shadow-2xs">
                        Sample
                      </span>
                    )}
                    <div className="transition duration-200 group-hover:scale-[1.01]">
                      <ScaledResumePreview
                        resume={previewResume}
                        template={template}
                        aspectRatio="210 / 260"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 p-4 pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                          {primaryStyle}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {layoutLabel}
                        </span>
                      </div>
                      <span
                        className="flex shrink-0 items-center gap-1"
                        title={`Palette: ${design.headerBg} & ${design.accent}`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-slate-300"
                          style={{ backgroundColor: design.headerBg }}
                        />
                        <span
                          className="h-3 w-3 rounded-full border border-slate-300"
                          style={{ backgroundColor: design.accent }}
                        />
                      </span>
                    </div>

                    <h2 className="truncate text-base font-bold text-slate-900">
                      {template.name}
                    </h2>

                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-500">
                      {template.description ||
                        "Structured A4 resume layout engineered for clear recruiter scanning."}
                    </p>

                    <p className="text-[11px] font-medium text-slate-400">
                      {design.fontHeading} + {design.fontBody} · {capitalize(design.density)}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2 px-4 pb-4 pt-1">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="flex-1 py-2"
                    onClick={() => setSelectedTemplate(template)}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Preview
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="flex-1 py-2"
                    onClick={() => handleSelectTemplate(template.id)}
                  >
                    Use template
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selectedTemplate)}
        onClose={() => setSelectedTemplate(null)}
        size="xl"
        title={selectedTemplate?.name || "Template Preview"}
        description={
          selectedTemplate && selectedDesign
            ? `${selectedStyleMeta?.primaryStyle || "Professional"} · ${getLayoutDisplayLabel(
                selectedTemplate,
                selectedDesign,
              )} · ${selectedDesign.fontHeading} + ${selectedDesign.fontBody}`
            : undefined
        }
        headerMeta={
          selectedTemplate && selectedDesign ? (
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: selectedDesign.accent }}
              />
              <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                {selectedStyleMeta?.primaryStyle || "Professional"}
              </span>
            </div>
          ) : null
        }
      >
        {selectedTemplate && selectedDesign && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="min-w-0 space-y-3 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs">
                <span className="font-medium text-slate-600">
                  {isSampleMode
                    ? "Preview-only sample resume (your own resume starts clean)"
                    : `Previewing "${activeUserResume?.title || "My Profile"}"`}
                </span>
                {isAuthenticated && (
                  <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => setPreviewMode("sample")}
                      className={`rounded px-2.5 py-1 text-[11px] font-semibold transition ${
                        isSampleMode
                          ? "bg-brand-600 text-white"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Sample Data
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode("user")}
                      className={`rounded px-2.5 py-1 text-[11px] font-semibold transition ${
                        !isSampleMode
                          ? "bg-emerald-600 text-white"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      My Resume
                    </button>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-100 p-4 sm:p-5">
                <ResumePreview
                  resume={getPreviewResumeFor(selectedTemplate)}
                  template={selectedTemplate}
                />
              </div>
            </div>

            <div className="flex min-w-0 flex-col justify-between gap-6 lg:col-span-4">
              <div className="space-y-5">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    About This Design
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {selectedTemplate.description ||
                      "A clean, structured layout built to keep your experience easy to scan."}
                  </p>
                </div>

                <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Resume Style</span>
                    <span className="font-semibold text-slate-900">
                      {selectedStyleMeta?.primaryStyle || "Professional"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Layout Structure</span>
                    <span className="font-semibold text-slate-900">
                      {getLayoutDisplayLabel(selectedTemplate, selectedDesign)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Heading Font</span>
                    <span className="font-semibold text-slate-900">
                      {selectedDesign.fontHeading}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Body Font</span>
                    <span className="font-semibold text-slate-900">
                      {selectedDesign.fontBody}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Spacing Density</span>
                    <span className="font-semibold text-slate-900">
                      {capitalize(selectedDesign.density)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Palette</span>
                    <span className="flex items-center gap-1.5">
                      <span
                        className="h-4 w-4 rounded-full border border-slate-300"
                        style={{ backgroundColor: selectedDesign.headerBg }}
                        title={`Header: ${selectedDesign.headerBg}`}
                      />
                      <span
                        className="h-4 w-4 rounded-full border border-slate-300"
                        style={{ backgroundColor: selectedDesign.accent }}
                        title={`Accent: ${selectedDesign.accent}`}
                      />
                      <span
                        className="h-4 w-4 rounded-full border border-slate-300"
                        style={{ backgroundColor: selectedDesign.surfaceTint }}
                        title={`Surface tint: ${selectedDesign.surfaceTint}`}
                      />
                    </span>
                  </div>
                </div>

                {(selectedTemplate.tags || []).length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Best Suited For
                    </h4>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(selectedTemplate.tags || []).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2.5 border-t border-slate-200 pt-4">
                <Button
                  type="button"
                  size="lg"
                  className="w-full"
                  onClick={() => handleSelectTemplate(selectedTemplate.id)}
                >
                  <Layers className="h-4 w-4" aria-hidden="true" />
                  Use This Template (Blank Resume)
                </Button>

                {activeUserResume?._id && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    className="w-full"
                    onClick={() =>
                      handleApplyToExistingResume(
                        activeUserResume._id,
                        selectedTemplate.id,
                      )
                    }
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    <span className="truncate">
                      Open &ldquo;{activeUserResume.title || "My Resume"}&rdquo; Here
                    </span>
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </main>
  );
};

export default Templates;
