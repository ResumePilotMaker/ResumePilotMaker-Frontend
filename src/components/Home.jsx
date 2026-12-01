import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileDown,
  LayoutTemplate,
  MapPin,
  Radar,
  Sparkles,
} from "lucide-react";
import { useResume } from "../contex/resumeContext";
import { careerApi } from "../services/platform";
import {
  LAYOUT_LABELS,
  TEMPLATES,
  normalizeTemplateMeta,
  resolveTemplateDesign,
} from "../utils/templates";
import { hasSubstantialResumeContent } from "../utils/templateSamples";
import { Button } from "./common/ui";
import TemplateThumbnail from "./templates/TemplateThumbnail";

const HERO_LAYOUT_TABS = [
  { layout: "executive", shortLabel: "Executive" },
  { layout: "sidebar-left", shortLabel: "Sidebar" },
  { layout: "swiss-minimal", shortLabel: "Swiss" },
];

const PREFERRED_SHOWCASE_LAYOUTS = [
  "executive",
  "sidebar-left",
  "editorial-split",
  "swiss-minimal",
];

const WORKFLOW_STEPS = [
  {
    number: "01",
    title: "Pick a real layout & write",
    description:
      "Enter your experience once and switch freely between Executive, Sidebar, Editorial, Classic Serif, Tech, or Swiss layouts.",
    icon: LayoutTemplate,
    iconWrap: "bg-brand-50 text-brand-600",
    cardBorder: "border-slate-200",
  },
  {
    number: "02",
    title: "Scan for missing skills",
    description:
      "Upload a PDF or DOCX—or choose a saved resume—to match real career domains, spot priority skill gaps, and rank live openings.",
    icon: Radar,
    iconWrap: "bg-accent-50 text-accent-600",
    cardBorder: "border-accent-200",
  },
  {
    number: "03",
    title: "Refine & export A4 PDF",
    description:
      "Strengthen your resume with targeted updates and export a clean, recruiter-ready A4 PDF on web or desktop.",
    icon: FileDown,
    iconWrap: "bg-emerald-50 text-emerald-700",
    cardBorder: "border-slate-200",
  },
];

const Home = () => {
  const navigate = useNavigate();
  const { isAuthenticated, templates, resumes } = useResume();

  const [heroTab, setHeroTab] = useState("builder");
  const [selectedHeroLayout, setSelectedHeroLayout] = useState("sidebar-left");
  const [selectedDomain, setSelectedDomain] = useState("");
  const [careerState, setCareerState] = useState({
    loading: true,
    jobs: [],
    domains: [],
  });

  // Load real active job circulars & career domains from the public API.
  useEffect(() => {
    let cancelled = false;

    const loadCareerOverview = async () => {
      try {
        const res = await careerApi.getJobs();
        if (cancelled) return;
        const jobs = Array.isArray(res?.data?.jobs) ? res.data.jobs : [];
        const domains = Array.isArray(res?.data?.domains) ? res.data.domains : [];
        setCareerState({ loading: false, jobs, domains });
      } catch {
        if (!cancelled) {
          setCareerState({ loading: false, jobs: [], domains: [] });
        }
      }
    };

    loadCareerOverview();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeTemplates = useMemo(() => {
    const source =
      Array.isArray(templates) && templates.length > 0
        ? templates
        : Object.values(TEMPLATES);
    return source
      .filter((t) => t?.isActive !== false)
      .map(normalizeTemplateMeta)
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
  }, [templates]);

  const distinctLayoutCount = useMemo(() => {
    const layouts = new Set(
      activeTemplates.map((t) => resolveTemplateDesign(t).layout),
    );
    return layouts.size || 6;
  }, [activeTemplates]);

  // Pick 4 templates that highlight distinct layout structures first.
  const featuredTemplates = useMemo(() => {
    const picked = [];
    const usedIds = new Set();

    for (const layout of PREFERRED_SHOWCASE_LAYOUTS) {
      const match = activeTemplates.find(
        (t) => resolveTemplateDesign(t).layout === layout && !usedIds.has(t.id),
      );
      if (match) {
        picked.push(match);
        usedIds.add(match.id);
      }
    }

    for (const template of activeTemplates) {
      if (picked.length >= 4) break;
      if (!usedIds.has(template.id)) {
        picked.push(template);
        usedIds.add(template.id);
      }
    }

    return picked;
  }, [activeTemplates]);

  const heroTemplate = useMemo(() => {
    return (
      activeTemplates.find(
        (t) => resolveTemplateDesign(t).layout === selectedHeroLayout,
      ) || activeTemplates[0]
    );
  }, [activeTemplates, selectedHeroLayout]);

  // Only pass real signed-in identity when the user has a substantial saved
  // resume (never display gibberish/placeholder text from an empty draft).
  const substantialResume = useMemo(
    () =>
      isAuthenticated && Array.isArray(resumes)
        ? resumes.find((item) => hasSubstantialResumeContent(item)) || null
        : null,
    [isAuthenticated, resumes],
  );
  const realUserName = substantialResume?.personalInfo?.fullname?.trim() || "";
  const realUserRole = substantialResume?.personalInfo?.role?.trim() || "";

  // Domains that have at least one active live job circular for the Analyzer preview tab.
  const previewDomains = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const job of careerState.jobs) {
      if (job?.domain && !seen.has(job.domain)) {
        seen.add(job.domain);
        list.push(job.domain);
      }
      if (list.length >= 4) break;
    }
    return list;
  }, [careerState.jobs]);

  const activePreviewDomain =
    selectedDomain && previewDomains.includes(selectedDomain)
      ? selectedDomain
      : previewDomains[0] || "";

  const activePreviewJob = useMemo(() => {
    if (!activePreviewDomain) return careerState.jobs[0] || null;
    return (
      careerState.jobs.find((job) => job.domain === activePreviewDomain) ||
      careerState.jobs[0] ||
      null
    );
  }, [careerState.jobs, activePreviewDomain]);

  const handleCreateNew = () => {
    if (isAuthenticated) {
      navigate("/editor/new");
    } else {
      navigate("/login", { state: { from: "/editor/new" } });
    }
  };

  const handleOpenAnalyzer = () => {
    if (isAuthenticated) {
      navigate("/career-assistant");
    } else {
      navigate("/login", { state: { from: "/career-assistant" } });
    }
  };

  const handleUseTemplate = (templateId) => {
    const target = `/editor/new?template=${encodeURIComponent(templateId)}`;
    if (isAuthenticated) {
      navigate(target);
    } else {
      navigate("/login", { state: { from: target } });
    }
  };

  const heroDesign = heroTemplate ? resolveTemplateDesign(heroTemplate) : null;

  return (
    <div className="bg-slate-50 text-slate-900">
      {/* =====================================================================
          HERO — OPTION 1: SPLIT STUDIO SHOWCASE
          ===================================================================== */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Column: Value Proposition + 2 Clean CTAs */}
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1 text-xs font-semibold text-brand-700">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Resume Builder + Resume Analyzer in One Workspace
              </div>

              <h1 className="font-display text-3xl font-bold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl">
                Write a sharper resume. Spot missing skills before you apply.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-600">
                Build clean, ATS-friendly resumes across {distinctLayoutCount} distinct
                layouts, then check your resume against live job requirements to see which
                skills to strengthen next.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button type="button" onClick={handleCreateNew} className="px-5 py-2.5">
                  Build your resume
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleOpenAnalyzer}
                  className="px-5 py-2.5"
                >
                  <Radar className="h-4 w-4 text-accent-600" aria-hidden="true" />
                  Analyze your Resume
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs font-medium text-slate-500 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  {distinctLayoutCount} distinct A4 layouts
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  Web &amp; Desktop PDF export
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  Live job skill matching
                </span>
              </div>
            </div>

            {/* Right Column: Interactive Live Product Frame */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-900/5">
                {/* Product Mode Tabs */}
                <div
                  role="tablist"
                  aria-label="Preview ResumePilot tools"
                  className="grid grid-cols-2 gap-1.5 border-b border-slate-200 bg-slate-50 p-1.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={heroTab === "builder"}
                    onClick={() => setHeroTab("builder")}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                      heroTab === "builder"
                        ? "border border-slate-200 bg-white text-slate-900 shadow-2xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Resume Builder
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={heroTab === "analyzer"}
                    onClick={() => setHeroTab("analyzer")}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                      heroTab === "analyzer"
                        ? "border border-slate-200 bg-white text-accent-700 shadow-2xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Resume Analyzer
                  </button>
                </div>

                {heroTab === "builder" ? (
                  <div className="space-y-4 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Live layout preview
                      </span>
                      <div className="flex items-center gap-1">
                        {HERO_LAYOUT_TABS.map((item) => {
                          const active = selectedHeroLayout === item.layout;
                          return (
                            <button
                              key={item.layout}
                              type="button"
                              onClick={() => setSelectedHeroLayout(item.layout)}
                              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                                active
                                  ? "bg-brand-600 text-white"
                                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                              }`}
                            >
                              {item.shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                      {heroTemplate && (
                        <TemplateThumbnail
                          template={heroTemplate}
                          name={realUserName}
                          role={realUserRole}
                          heightClass="h-44"
                        />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">
                          {heroTemplate?.name || "Precision Template"}
                        </p>
                        <p className="text-slate-500">
                          {heroDesign ? LAYOUT_LABELS[heroDesign.layout] : "A4 Layout"} ·
                          Switch anytime without re-typing
                        </p>
                      </div>
                      {heroTemplate && (
                        <button
                          type="button"
                          onClick={() => handleUseTemplate(heroTemplate.id)}
                          className="shrink-0 font-semibold text-brand-600 hover:text-brand-700"
                        >
                          Try layout →
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-600">
                        Live Job Requirements
                      </span>
                      <span className="rounded-full bg-accent-50 px-2.5 py-0.5 text-[11px] font-semibold text-accent-700">
                        {careerState.jobs.length > 0
                          ? `${careerState.jobs.length} active openings`
                          : "Skill matching"}
                      </span>
                    </div>

                    {careerState.loading ? (
                      <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
                        <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200" />
                        <div className="flex gap-1.5 pt-2">
                          <div className="h-5 w-16 animate-pulse rounded bg-slate-200" />
                          <div className="h-5 w-20 animate-pulse rounded bg-slate-200" />
                          <div className="h-5 w-14 animate-pulse rounded bg-slate-200" />
                        </div>
                      </div>
                    ) : activePreviewJob ? (
                      <>
                        {previewDomains.length > 1 && (
                          <div className="flex flex-wrap gap-1.5">
                            {previewDomains.map((domain) => {
                              const active = domain === activePreviewDomain;
                              return (
                                <button
                                  key={domain}
                                  type="button"
                                  onClick={() => setSelectedDomain(domain)}
                                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                                    active
                                      ? "bg-accent-600 text-white"
                                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                  }`}
                                >
                                  {domain}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-slate-900">
                                {activePreviewJob.title}
                              </p>
                              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                                <span className="inline-flex items-center gap-1">
                                  <Briefcase className="h-3 w-3" aria-hidden="true" />
                                  {activePreviewJob.company}
                                </span>
                                {activePreviewJob.location && (
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="h-3 w-3" aria-hidden="true" />
                                    {activePreviewJob.location}
                                  </span>
                                )}
                              </p>
                            </div>
                            {activePreviewJob.workMode && (
                              <span className="shrink-0 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                                {activePreviewJob.workMode}
                              </span>
                            )}
                          </div>

                          <div>
                            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                              Required skills checked by analyzer
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {(activePreviewJob.skills || []).slice(0, 6).map((skill) => (
                                <span
                                  key={skill}
                                  className="rounded-md border border-accent-200 bg-white px-2 py-0.5 text-xs font-medium text-accent-700"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
                        Upload a PDF or DOCX resume, or pick any saved resume to detect your
                        best-fit career track, see missing skills, and browse matching job
                        circulars.
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                      <span className="text-slate-600">
                        Upload PDF/DOCX or pick a saved resume
                      </span>
                      <button
                        type="button"
                        onClick={handleOpenAnalyzer}
                        className="shrink-0 font-semibold text-accent-600 hover:text-accent-700"
                      >
                        Analyze now →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          REAL LIVE PLATFORM CAPABILITIES STRIP
          ===================================================================== */}
      <section
        aria-label="Platform overview"
        className="border-b border-slate-200 bg-slate-50"
      >
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <div className="text-center">
              <p className="font-display text-2xl font-bold tabular-nums text-slate-900">
                {activeTemplates.length}
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                Active Templates
              </p>
            </div>

            <div className="text-center">
              <p className="font-display text-2xl font-bold tabular-nums text-brand-600">
                {distinctLayoutCount}
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                Distinct Resume Layouts
              </p>
            </div>

            <div className="text-center">
              <p className="font-display text-2xl font-bold tabular-nums text-accent-600">
                {careerState.domains.length > 0 ? careerState.domains.length : "Live"}
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                Career Domains
              </p>
            </div>

            <div className="text-center">
              <p className="font-display text-2xl font-bold tabular-nums text-emerald-700">
                {careerState.jobs.length > 0 ? careerState.jobs.length : "Web + Desktop"}
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                {careerState.jobs.length > 0
                  ? "Active Job Circulars"
                  : "Clean A4 PDF Export"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          3-STEP WORKFLOW
          ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            How it works
          </p>
          <h2 className="font-display mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            One calm workflow from blank page to job match
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            Draft your resume, test it against real hiring requirements, and export a clean
            A4 PDF without switching between disconnected tools.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {WORKFLOW_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className={`rounded-xl border bg-white p-6 transition hover:shadow-md ${step.cardBorder}`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${step.iconWrap}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs font-semibold text-slate-400">
                    Step {step.number}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          FEATURED TEMPLATES SHOWCASE (REAL MULTI-LAYOUT THUMBNAILS)
          ===================================================================== */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                Templates
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Distinct layouts for every career path
              </h2>
            </div>
            <Link
              to="/templates"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 transition hover:text-brand-700"
            >
              Browse all templates
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredTemplates.map((template) => {
              const design = resolveTemplateDesign(template);
              const layoutLabel = LAYOUT_LABELS[design.layout] || "A4 Layout";
              return (
                <div
                  key={template.id}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition hover:border-brand-300 hover:shadow-md"
                >
                  <div>
                    <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                      <TemplateThumbnail
                        template={template}
                        name={realUserName}
                        role={realUserRole}
                        heightClass="h-36"
                      />
                    </div>

                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        {template.category || "Professional"}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">
                        {layoutLabel}
                      </span>
                    </div>

                    <h3 className="mt-2 text-sm font-bold text-slate-900">
                      {template.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                      {template.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleUseTemplate(template.id)}
                    className="mt-4 w-full rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 transition hover:border-brand-600 hover:bg-brand-600 hover:text-white"
                  >
                    Use template
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          CLEAN CLOSING CTA BANNER (NO FAKE 5-STAR RATING)
          ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-slate-200 bg-white p-7 shadow-xs sm:flex-row sm:items-center sm:p-9">
          <div className="max-w-xl">
            <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Ready to build and verify your next resume?
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Start with a clean layout in the resume editor or run your current resume through
              the analyzer to check your job readiness.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" onClick={handleCreateNew} className="px-5 py-2.5">
              Create free resume
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={handleOpenAnalyzer}
              className="px-5 py-2.5"
            >
              Open Resume Analyzer
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
