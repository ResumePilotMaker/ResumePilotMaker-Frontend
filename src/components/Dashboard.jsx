import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Layers,
  Plus,
  Radar,
  Sparkles,
} from "lucide-react";
import { useResume } from "../contex/resumeContext";
import { careerApi } from "../services/platform";
import {
  LAYOUT_LABELS,
  TEMPLATES,
  normalizeTemplateMeta,
  resolveTemplate,
  resolveTemplateDesign,
} from "../utils/templates";
import { Button, Card } from "./common/ui";
import { Spinner } from "./common/feedback";
import TemplateThumbnail from "./templates/TemplateThumbnail";

const STARTER_LAYOUTS = ["sidebar-left", "swiss-minimal", "executive"];

const formatShortDate = (value, prefix = "Updated") => {
  if (!value) return `${prefix} recently`;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return `${prefix} recently`;
  return `${prefix} ${date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })}`;
};

const normalizeGapItem = (gap) => {
  if (typeof gap === "string") {
    return { skill: gap, priority: "Medium" };
  }
  return {
    skill: gap?.skill || gap?.name || "",
    priority: gap?.priority || gap?.proficiency_level || "Medium",
  };
};

const priorityPillClass = (priority) => {
  const p = String(priority || "").toLowerCase();
  if (p === "high") return "border-rose-200 bg-rose-50 text-rose-700";
  if (p === "medium") return "border-amber-200 bg-amber-50 text-amber-800";
  return "border-slate-200 bg-slate-50 text-slate-700";
};

/**
 * Step F4 — Option 1: Clean Studio Command Center Dashboard.
 *
 * Connects real saved resumes (with layout-accurate miniature previews) and
 * real Resume Analyzer history (`GET /api/career/history`) inside the Clean Studio
 * workspace shell.
 */
const Dashboard = () => {
  const navigate = useNavigate();
  const { user, resumes, templates, isAuthenticated, authchecked } = useResume();

  const [historyState, setHistoryState] = useState({
    loading: true,
    latest: null,
    history: [],
  });

  useEffect(() => {
    if (authchecked && !isAuthenticated) {
      navigate("/login", { replace: true, state: { from: "/dashboard" } });
    }
  }, [authchecked, isAuthenticated, navigate]);

  useEffect(() => {
    if (!authchecked || !isAuthenticated) return undefined;
    let cancelled = false;

    const loadHistory = async () => {
      try {
        const res = await careerApi.getHistory(5);
        if (cancelled) return;
        setHistoryState({
          loading: false,
          latest: res?.data?.latest || null,
          history: Array.isArray(res?.data?.history) ? res.data.history : [],
        });
      } catch {
        if (!cancelled) {
          setHistoryState({ loading: false, latest: null, history: [] });
        }
      }
    };

    loadHistory();
    return () => {
      cancelled = true;
    };
  }, [authchecked, isAuthenticated]);

  const latestAnalysis = historyState.latest;

  const latestGaps = useMemo(() => {
    const raw = latestAnalysis?.skillGaps || latestAnalysis?.skill_gaps || [];
    return raw.map(normalizeGapItem).filter((item) => Boolean(item.skill));
  }, [latestAnalysis]);

  const profileCompletion = useMemo(() => {
    const checks = [
      Boolean(user?.name),
      Boolean(user?.email),
      resumes.length > 0,
      resumes.some((resume) => Boolean(resume.personalInfo?.role)),
      resumes.some((resume) => Boolean(String(resume.skills || "").trim())),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [resumes, user]);

  const recentResumes = useMemo(
    () =>
      [...resumes]
        .sort(
          (a, b) =>
            new Date(b.updatedAt || b.createdAt || 0) -
            new Date(a.updatedAt || a.createdAt || 0),
        )
        .slice(0, 4),
    [resumes],
  );

  const activeTemplates = useMemo(() => {
    const source =
      Array.isArray(templates) && templates.length > 0
        ? templates
        : Object.values(TEMPLATES);
    return source
      .filter((t) => t?.isActive !== false)
      .map(normalizeTemplateMeta);
  }, [templates]);

  // Pick 3 templates covering 3 distinct layout structures for Quick Start.
  const starterTemplates = useMemo(() => {
    const picked = [];
    const usedIds = new Set();

    for (const layout of STARTER_LAYOUTS) {
      const match = activeTemplates.find(
        (t) => resolveTemplateDesign(t).layout === layout && !usedIds.has(t.id),
      );
      if (match) {
        picked.push(match);
        usedIds.add(match.id);
      }
    }

    for (const template of activeTemplates) {
      if (picked.length >= 3) break;
      if (!usedIds.has(template.id)) {
        picked.push(template);
        usedIds.add(template.id);
      }
    }
    return picked;
  }, [activeTemplates]);

  if (!authchecked || !isAuthenticated) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner label="Loading workspace..." />
      </div>
    );
  }

  const firstName = user?.name?.trim()?.split(/\s+/)[0] || "there";
  const latestDomain =
    latestAnalysis?.selectedDomain || latestAnalysis?.detectedDomain || "";
  const readinessScore = latestAnalysis
    ? Math.round(Number(latestAnalysis.readinessScore ?? 0))
    : null;
  const topMatchScore = latestAnalysis
    ? Math.round(Number(latestAnalysis.topMatchScore ?? 0))
    : null;

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      {/* Header Greeting + Focused Actions */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your resumes, track resume readiness, and close missing skills from one
            workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate("/career-assistant")}
          >
            <Radar className="h-4 w-4 text-accent-600" aria-hidden="true" />
            Analyze Resume
          </Button>
          <Button type="button" onClick={() => navigate("/editor/new")}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create resume
          </Button>
        </div>
      </header>

      {/* 4-KPI Command Strip */}
      <section
        aria-label="Workspace metrics"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <Card className="p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500">Saved Resumes</p>
              <p className="font-display mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
                {resumes.length}
              </p>
            </div>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <Link
            to="/my-resumes"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 transition hover:text-brand-700"
          >
            View all <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">Resume Readiness</p>
              <p
                className={`font-display mt-1.5 text-2xl font-bold tabular-nums ${
                  readinessScore !== null ? "text-emerald-700" : "text-slate-400"
                }`}
              >
                {readinessScore !== null ? `${readinessScore}%` : "—"}
              </p>
            </div>
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
              <Radar className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 truncate text-xs text-slate-500">
            {latestDomain || (
              <Link
                to="/career-assistant"
                className="font-semibold text-accent-600 hover:underline"
              >
                Run your first scan
              </Link>
            )}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500">Priority Skill Gaps</p>
              <p
                className={`font-display mt-1.5 text-2xl font-bold tabular-nums ${
                  latestAnalysis
                    ? latestGaps.length > 0
                      ? "text-amber-600"
                      : "text-emerald-700"
                    : "text-slate-400"
                }`}
              >
                {latestAnalysis ? latestGaps.length : "—"}
              </p>
            </div>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {latestAnalysis
              ? latestGaps.length > 0
                ? "From latest resume scan"
                : "No missing gaps found"
              : "No gaps checked yet"}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500">Profile Readiness</p>
              <p className="font-display mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
                {profileCompletion}%
              </p>
            </div>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${profileCompletion}%` }}
            />
          </div>
        </Card>
      </section>

      {/* Main 2-Column Split: Recent Resumes (left) + Latest Resume Analysis (right) */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Left: Recent Resumes */}
        <Card className="flex min-w-0 flex-col justify-between overflow-hidden lg:col-span-7">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Recent resumes</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Pick up right where you left off.
                </p>
              </div>
              <Link
                to="/my-resumes"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 transition hover:text-brand-700"
              >
                View all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {recentResumes.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {recentResumes.map((resume) => {
                  const template = resolveTemplate(resume.templateId, templates);
                  return (
                    <div
                      key={resume._id}
                      className="flex items-center gap-3.5 px-5 py-3.5 transition hover:bg-slate-50/80"
                    >
                      <Link
                        to={`/editor/${resume._id}`}
                        className="flex min-w-0 flex-1 items-center gap-3.5"
                      >
                        <TemplateThumbnail template={template} compact />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {resume.title || "Untitled Resume"}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {template.name} · {formatShortDate(resume.updatedAt)}
                          </p>
                        </div>
                      </Link>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <Link
                          to={`/editor/${resume._id}`}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-700"
                        >
                          Edit
                        </Link>
                        <Link
                          to="/career-assistant"
                          state={{ resumeId: resume._id }}
                          className="hidden rounded-lg border border-accent-200 bg-accent-50 px-2.5 py-1.5 text-xs font-semibold text-accent-700 transition hover:bg-accent-100 sm:inline-flex"
                        >
                          Analyze
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="px-6 py-12 text-center">
                <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                  <FileText className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-bold text-slate-900">No resumes yet</p>
                <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
                  Pick one of 6 distinct A4 layouts to build your first resume in minutes.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                  <Button type="button" size="sm" onClick={() => navigate("/editor/new")}>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Create first resume
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => navigate("/templates")}
                  >
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    Browse templates
                  </Button>
                </div>
              </div>
            )}
          </div>

          {recentResumes.length > 0 && (
            <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs">
              <span className="text-slate-500">Tailoring for a different role?</span>
              <Link
                to="/editor/new"
                className="inline-flex items-center gap-1 font-semibold text-brand-600 transition hover:text-brand-700"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                New resume
              </Link>
            </div>
          )}
        </Card>

        {/* Right: Latest Resume Analysis (Real data from GET /api/career/history) */}
        <Card className="flex min-w-0 flex-col justify-between p-5 lg:col-span-5">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Latest Resume Analysis</h2>
              <Link
                to="/career-assistant"
                className="text-xs font-semibold text-accent-600 transition hover:text-accent-700"
              >
                Resume Analyzer
              </Link>
            </div>

            {historyState.loading ? (
              <div className="space-y-3">
                <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
                <div className="h-12 animate-pulse rounded-xl bg-slate-100" />
                <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
              </div>
            ) : latestAnalysis ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-accent-100 bg-accent-50/50 p-3.5">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-600">
                      Detected Career Track
                    </p>
                    <p className="mt-0.5 truncate text-sm font-bold text-slate-900">
                      {latestDomain || "General Track"}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {formatShortDate(latestAnalysis.createdAt, "Scanned")}
                      {latestAnalysis.fileName ? ` · ${latestAnalysis.fileName}` : ""}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-display text-2xl font-bold tabular-nums text-emerald-700">
                      {readinessScore}%
                    </p>
                    <p className="text-[11px] font-medium text-slate-500">Readiness</p>
                  </div>
                </div>

                {latestGaps.length > 0 ? (
                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Top priority gaps to add
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {latestGaps.slice(0, 4).map((gap) => (
                        <span
                          key={gap.skill}
                          className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${priorityPillClass(
                            gap.priority,
                          )}`}
                        >
                          {gap.skill}
                          {gap.priority ? ` · ${gap.priority}` : ""}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                    Your latest resume matches the core required skills for this track.
                  </p>
                )}

                {latestAnalysis.topJobTitle && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Top Matched Circular
                      </p>
                      <p className="truncate font-semibold text-slate-900">
                        {latestAnalysis.topJobTitle}
                        {latestAnalysis.topJobCompany
                          ? ` · ${latestAnalysis.topJobCompany}`
                          : ""}
                      </p>
                    </div>
                    {topMatchScore !== null && topMatchScore > 0 && (
                      <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                        {topMatchScore}% fit
                      </span>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-accent-200 bg-accent-50/40 px-5 py-7 text-center">
                <span className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent-100 text-accent-700">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-bold text-slate-900">
                  No resume analysis yet
                </p>
                <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
                  Upload a PDF or DOCX—or scan one of your saved resumes—to see your
                  readiness score, matched openings, and missing skills.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => navigate("/career-assistant")}
                  className="mt-4 bg-accent-600 hover:bg-accent-700"
                >
                  Run first resume analysis
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            )}
          </div>

          {latestAnalysis && (
            <Link
              to="/career-assistant"
              className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-accent-200 bg-accent-50 py-2 text-xs font-semibold text-accent-700 transition hover:bg-accent-100"
            >
              Open full Resume Analyzer report
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </Card>
      </section>

      {/* Compact Quick-Start Templates Strip */}
      <Card className="p-5">
        <div className="mb-3.5 flex items-center justify-between gap-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Start fresh with a layout
          </h2>
          <Link
            to="/templates"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 transition hover:text-brand-700"
          >
            All {activeTemplates.length} templates
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {starterTemplates.map((template) => {
            const design = resolveTemplateDesign(template);
            const layoutLabel = LAYOUT_LABELS[design.layout] || "A4 Layout";
            return (
              <Link
                key={template.id}
                to={`/editor/new?template=${encodeURIComponent(template.id)}`}
                className="group flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 transition hover:border-brand-300 hover:bg-white"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <TemplateThumbnail template={template} compact />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {template.name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">{layoutLabel}</p>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-semibold text-brand-600 transition group-hover:translate-x-0.5">
                  Use →
                </span>
              </Link>
            );
          })}
        </div>
      </Card>
    </main>
  );
};

export default Dashboard;
