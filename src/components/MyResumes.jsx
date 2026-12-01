import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Copy,
  Eye,
  FileText,
  Layers,
  LayoutGrid,
  List,
  Loader2,
  Pencil,
  Plus,
  Radar,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useResume } from "../contex/resumeContext";
import { resolveTemplate } from "../utils/templates";
import { computeResumeCompletion, normalizeResume } from "../utils/resume";
import { Button } from "./common/ui";
import { Spinner } from "./common/feedback";
import { ConfirmDialog, Modal } from "./common/Modal";
import ScaledResumePreview from "./templates/ScaledResumePreview";
import TemplateThumbnail from "./templates/TemplateThumbnail";

// Guard against missing/invalid ISO strings on legacy rows.
const formatDate = (value) => {
  if (!value) return "recently";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "recently"
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
};

const toTimestamp = (value) => {
  if (!value) return 0;
  const ts = new Date(value).getTime();
  return Number.isNaN(ts) ? 0 : ts;
};

/**
 * Step F7 — Option 1: Clean Studio Visual A4 Grid + List Toggle.
 *
 * Displays each saved resume with a real scaled A4 preview of the user's own
 * content in its selected template, alongside live search, sort, Quick Preview,
 * Edit, Analyze Resume, Duplicate (`POST /api/resumes/:id/duplicate`), and
 * accessible Delete confirmation (`ConfirmDialog`).
 */
const MyResumes = () => {
  const navigate = useNavigate();
  const {
    resumes,
    templates,
    isAuthenticated,
    authchecked,
    duplicateResume,
    deleteResume,
    loading,
  } = useResume();

  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("updated"); // updated | title | completion | oldest
  const [viewMode, setViewMode] = useState("grid"); // grid | list
  const [duplicatingId, setDuplicatingId] = useState(null);
  const [previewItem, setPreviewItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Wait for auth bootstrap so a browser reload never bounces signed-in users.
  useEffect(() => {
    if (authchecked && !isAuthenticated) {
      navigate("/login", { replace: true, state: { from: "/my-resumes" } });
    }
  }, [authchecked, isAuthenticated, navigate]);

  const enrichedResumes = useMemo(
    () =>
      (Array.isArray(resumes) ? resumes : []).map((resume) => {
        const normalized = normalizeResume(resume);
        const template = resolveTemplate(resume.templateId, templates);
        const completion = computeResumeCompletion(normalized);
        return {
          resume,
          normalized,
          template,
          completion,
          updatedTs: toTimestamp(resume.updatedAt || resume.createdAt),
        };
      }),
    [resumes, templates],
  );

  const visibleResumes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? enrichedResumes.filter(({ resume, normalized, template }) => {
          const haystack = [
            resume.title,
            normalized.personalInfo?.fullname,
            normalized.personalInfo?.role,
            template?.name,
            normalized.skills,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return haystack.includes(q);
        })
      : enrichedResumes;

    return [...filtered].sort((a, b) => {
      if (sortBy === "title") {
        return String(a.resume.title || "Untitled Resume").localeCompare(
          String(b.resume.title || "Untitled Resume"),
        );
      }
      if (sortBy === "completion") {
        return b.completion - a.completion || b.updatedTs - a.updatedTs;
      }
      if (sortBy === "oldest") {
        return a.updatedTs - b.updatedTs;
      }
      return b.updatedTs - a.updatedTs;
    });
  }, [enrichedResumes, searchQuery, sortBy]);

  const handleDuplicate = async (resumeId) => {
    if (duplicatingId) return;
    setDuplicatingId(resumeId);
    try {
      await duplicateResume(resumeId);
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?._id || isDeleting) return;
    setIsDeleting(true);
    try {
      const removed = await deleteResume(deleteTarget._id, {
        skipConfirm: true,
      });
      if (removed) {
        if (previewItem?.resume?._id === deleteTarget._id) {
          setPreviewItem(null);
        }
        setDeleteTarget(null);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleAnalyze = (resume) => {
    navigate("/career-assistant", {
      state: { resumeId: resume._id, resume },
    });
  };

  if (!authchecked || !isAuthenticated || (loading && resumes.length === 0)) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner label="Loading your resumes..." />
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      {/* Header Row */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            My Resumes
          </h1>
          <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-600 shadow-2xs">
            {resumes.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate("/templates")}
          >
            <Layers className="h-4 w-4 text-slate-500" aria-hidden="true" />
            Browse Templates
          </Button>
          <Button type="button" onClick={() => navigate("/editor/new")}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Resume
          </Button>
        </div>
      </header>

      {/* Search, Sort & View Toolbar */}
      {resumes.length > 0 && (
        <section
          aria-label="Filter and sort resumes"
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="relative min-w-0 flex-1 sm:max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, role, style, or skill..."
              aria-label="Search saved resumes"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-500 shadow-2xs">
              <span className="leading-none">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort resumes"
                className="cursor-pointer bg-transparent py-0 text-xs font-semibold leading-none text-slate-800 focus:outline-none"
              >
                <option value="updated">Recently updated</option>
                <option value="title">Title A–Z</option>
                <option value="completion">Completion %</option>
                <option value="oldest">Oldest first</option>
              </select>
            </label>

            <div
              role="group"
              aria-label="Layout view"
              className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-2xs"
            >
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-pressed={viewMode === "grid"}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                  viewMode === "grid"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-pressed={viewMode === "list"}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                  viewMode === "list"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                List
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Main Library Content */}
      {resumes.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
            <FileText className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="font-display mt-4 text-lg font-bold text-slate-900">
            No resumes yet
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Create a resume from scratch or start with a template.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <Button type="button" onClick={() => navigate("/editor/new")}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Resume
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate("/templates")}
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
              Browse Templates
            </Button>
          </div>
        </section>
      ) : visibleResumes.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="text-sm font-bold text-slate-900">No matching resumes</p>
          <p className="mt-1 text-xs text-slate-500">
            No saved resumes match &ldquo;{searchQuery.trim()}&rdquo;.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setSearchQuery("")}
            className="mt-4"
          >
            Clear search
          </Button>
        </section>
      ) : viewMode === "grid" ? (
        <section
          aria-label="Saved resumes grid"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {visibleResumes.map((item) => {
            const { resume, normalized, template, completion } = item;
            const title = resume.title || "Untitled Resume";
            const isDuplicating = duplicatingId === resume._id;

            return (
              <article
                key={resume._id}
                className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs transition duration-200 hover:border-brand-300 hover:shadow-md"
              >
                {/* Live Scaled A4 Preview Stage */}
                <div className="relative border-b border-slate-100 bg-slate-50/90 p-4 pb-3">
                  <Link
                    to={`/editor/${resume._id}`}
                    aria-label={`Open ${title} in editor`}
                    className="block transition duration-200 group-hover:-translate-y-0.5"
                  >
                    <ScaledResumePreview
                      resume={normalized}
                      template={template}
                      aspectRatio="210 / 260"
                    />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    aria-label={`Quick preview ${title}`}
                    className="absolute right-6 top-6 inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm transition hover:border-brand-300 hover:text-brand-700 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Preview
                  </button>
                </div>

                {/* Card Metadata + Actions */}
                <div className="flex flex-1 flex-col justify-between space-y-3.5 p-4">
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/editor/${resume._id}`}
                        className="truncate text-sm font-bold text-slate-900 transition group-hover:text-brand-600"
                      >
                        {title}
                      </Link>
                      <span className="shrink-0 text-[11px] font-semibold tabular-nums text-slate-500">
                        {completion}%
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {template.name} · Updated {formatDate(resume.updatedAt)}
                    </p>
                    <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${
                          completion >= 80 ? "bg-emerald-500" : "bg-brand-500"
                        }`}
                        style={{ width: `${completion}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <Link
                      to={`/editor/${resume._id}`}
                      className="inline-flex min-w-18 flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-2.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-brand-700"
                    >
                      <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleAnalyze(resume)}
                      className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg border border-accent-200 bg-accent-50 px-2 py-2 text-xs font-semibold text-accent-700 transition hover:bg-accent-100"
                    >
                      <Radar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Analyze
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(resume._id)}
                      disabled={Boolean(duplicatingId)}
                      title="Duplicate resume"
                      aria-label={`Duplicate ${title}`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
                    >
                      {isDuplicating ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(resume)}
                      title="Delete resume"
                      aria-label={`Delete ${title}`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section
          aria-label="Saved resumes list"
          className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs"
        >
          {visibleResumes.map((item) => {
            const { resume, template, completion } = item;
            const title = resume.title || "Untitled Resume";
            const isDuplicating = duplicatingId === resume._id;

            return (
              <div
                key={resume._id}
                className="flex flex-col gap-3 px-4 py-3.5 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
              >
                <Link
                  to={`/editor/${resume._id}`}
                  className="flex min-w-0 flex-1 items-center gap-3.5"
                >
                  <TemplateThumbnail template={template} compact />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900 hover:text-brand-600">
                      {title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {template.name} · {completion}% complete · Updated{" "}
                      {formatDate(resume.updatedAt)}
                    </p>
                  </div>
                </Link>

                <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    Preview
                  </button>
                  <Link
                    to={`/editor/${resume._id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleAnalyze(resume)}
                    className="inline-flex items-center gap-1 rounded-lg border border-accent-200 bg-accent-50 px-2.5 py-1.5 text-xs font-semibold text-accent-700 transition hover:bg-accent-100"
                  >
                    <Radar className="h-3.5 w-3.5" aria-hidden="true" />
                    Analyze
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(resume._id)}
                    disabled={Boolean(duplicatingId)}
                    title="Duplicate resume"
                    aria-label={`Duplicate ${title}`}
                    className="inline-flex h-7.5 w-7.5 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
                  >
                    {isDuplicating ? (
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(resume)}
                    title="Delete resume"
                    aria-label={`Delete ${title}`}
                    className="inline-flex h-7.5 w-7.5 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Quick Preview Modal */}
      <Modal
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.resume?.title || "Untitled Resume"}
        description={
          previewItem
            ? `${previewItem.template.name} · Updated ${formatDate(
                previewItem.resume.updatedAt,
              )} · ${previewItem.completion}% complete`
            : undefined
        }
        size="lg"
        footer={
          previewItem && (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={Boolean(duplicatingId)}
                onClick={async () => {
                  await handleDuplicate(previewItem.resume._id);
                  setPreviewItem(null);
                }}
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Duplicate
              </Button>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const target = previewItem.resume;
                    setPreviewItem(null);
                    handleAnalyze(target);
                  }}
                  className="border-accent-200 bg-accent-50 text-accent-700 hover:border-accent-300 hover:bg-accent-100 hover:text-accent-800"
                >
                  <Radar className="h-3.5 w-3.5" aria-hidden="true" />
                  Analyze Resume
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const targetId = previewItem.resume._id;
                    setPreviewItem(null);
                    navigate(`/editor/${targetId}`);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Open in Editor
                </Button>
              </div>
            </div>
          )
        }
      >
        {previewItem && (
          <div className="flex justify-center rounded-xl bg-slate-100/90 p-3 sm:p-6">
            <div className="w-full max-w-[540px]">
              <ScaledResumePreview
                resume={previewItem.normalized}
                template={previewItem.template}
                aspectRatio="210 / 297"
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Accessible Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete resume?"
        message={
          <>
            Are you sure you want to permanently delete{" "}
            <strong className="font-semibold text-slate-900">
              {deleteTarget?.title || "Untitled Resume"}
            </strong>
            ? This action cannot be undone.
          </>
        }
        confirmLabel="Delete resume"
        danger
        busy={isDeleting}
      />
    </main>
  );
};

export default MyResumes;
