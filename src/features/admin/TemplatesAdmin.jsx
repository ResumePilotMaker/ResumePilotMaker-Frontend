import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  FileText,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { adminApi } from "../../services/platform";
import { useApiQuery } from "../../hooks/useApiQuery";
import { useApiAction } from "../../hooks/useApiAction";
import { Button, Card, StatusMessage } from "../../components/common/ui";
import {
  Badge,
  EmptyState,
  PageHeader,
  SkeletonRows,
} from "../../components/common/feedback";
import { Select, Toggle } from "../../components/common/form";
import { ConfirmDialog } from "../../components/common/Modal";
import {
  LAYOUT_LABELS,
  formatTemplateSlug,
  normalizeTemplateMeta,
  resolveTemplateDesign,
} from "../../utils/templates";
import TemplateThumbnail from "../../components/templates/TemplateThumbnail";
import { TEMPLATE_CATEGORIES, formatDate } from "./adminFormat";
import TemplateFormModal from "./TemplateFormModal";

const CATEGORY_TONES = {
  Corporate: "blue",
  Executive: "slate",
  Tech: "violet",
  Creative: "amber",
};

const TemplatesAdmin = () => {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const openNew = params.get("new") === "1";

  const query = useApiQuery(
    useCallback(() => adminApi.listTemplates(), []),
    (d) => d.templates,
  );
  const templates = useMemo(
    () => (query.data ?? []).map(normalizeTemplateMeta),
    [query.data],
  );

  const statusAndSearchTemplates = useMemo(() => {
    const term = search.trim().toLowerCase();
    return templates.filter(
      (t) =>
        (!term ||
          [
            t.name,
            t.id,
            formatTemplateSlug(t.id),
            t.category,
            t.description,
            ...(t.tags ?? []),
          ].some((v) => String(v ?? "").toLowerCase().includes(term))) &&
        (!status || (status === "active" ? t.isActive : !t.isActive)),
    );
  }, [templates, search, status]);

  const categoryCounts = useMemo(() => {
    const counts = { All: statusAndSearchTemplates.length };
    for (const cat of TEMPLATE_CATEGORIES) {
      counts[cat] = statusAndSearchTemplates.filter(
        (t) => t.category === cat,
      ).length;
    }
    return counts;
  }, [statusAndSearchTemplates]);

  const visible = useMemo(
    () =>
      statusAndSearchTemplates.filter(
        (t) => !category || t.category === category,
      ),
    [statusAndSearchTemplates, category],
  );

  const activeCount = useMemo(
    () => templates.filter((t) => t.isActive).length,
    [templates],
  );
  const totalResumesUsingTemplates = useMemo(
    () => templates.reduce((sum, t) => sum + (Number(t.resumeCount) || 0), 0),
    [templates],
  );

  const closeModal = () => {
    setEditing(null);
    if (openNew) setParams({}, { replace: true });
  };

  const save = useApiAction(
    useCallback(
      (payload, target) =>
        target
          ? adminApi.updateTemplate(target.id, payload)
          : adminApi.createTemplate(payload),
      [],
    ),
    {
      success: (data) => `Template "${data.template.name}" saved`,
      error: "Could not save the template",
      onSuccess: () => {
        closeModal();
        query.reload();
      },
    },
  );

  const toggleActive = useApiAction(
    useCallback(
      (template) =>
        adminApi.updateTemplate(template.id, { isActive: !template.isActive }),
      [],
    ),
    {
      success: (data) =>
        `"${data.template.name}" is now ${data.template.isActive ? "active" : "hidden"}`,
      error: "Could not change template status",
      onSuccess: () => query.reload(),
    },
  );

  const remove = useApiAction(
    useCallback((template) => adminApi.deleteTemplate(template.id), []),
    {
      success: "Template deleted",
      error: "Could not delete the template",
      onSuccess: () => {
        setToDelete(null);
        query.reload();
      },
    },
  );

  const modalTemplate = editing && editing !== "new" ? editing : null;
  const modalOpen = Boolean(editing) || openNew;

  return (
    <>
      <PageHeader
        eyebrow="Catalogue"
        title="Templates"
        description="Manage resume templates, visual design tokens, and public availability."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={query.reload}
              aria-label="Refresh templates"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            <Button size="sm" onClick={() => setEditing("new")}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New template
            </Button>
          </>
        }
      />

      {query.errorMessage && (
        <StatusMessage className="mb-4">{query.errorMessage}</StatusMessage>
      )}

      <Card className="min-w-0 overflow-hidden">
        <div className="space-y-3 border-b border-slate-100 p-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
            <label className="relative block">
              <span className="sr-only">Search templates</span>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, slug, or tag..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear template search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </label>

            <Select
              aria-label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={[
                { value: "active", label: "Active" },
                { value: "hidden", label: "Hidden" },
              ]}
              placeholder="Any status"
            />
          </div>

          {templates.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCategory("")}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    !category
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  All ({categoryCounts.All})
                </button>
                {TEMPLATE_CATEGORIES.map((cat) => {
                  const count = categoryCounts[cat] ?? 0;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(category === cat ? "" : cat)}
                      className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                        category === cat
                          ? "bg-brand-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {cat} ({count})
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-2.5">
                <span>
                  <strong className="text-slate-800">{activeCount}</strong>{" "}
                  active
                </span>
                <span>·</span>
                <span>
                  <strong className="text-slate-800">
                    {totalResumesUsingTemplates}
                  </strong>{" "}
                  saved resume{totalResumesUsingTemplates === 1 ? "" : "s"}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm md:min-w-[820px]">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-3 font-semibold md:px-4">Template</th>
                <th className="hidden px-3 py-3 font-semibold md:table-cell md:px-4">
                  Category
                </th>
                <th className="hidden px-3 py-3 font-semibold md:table-cell md:px-4">
                  Layout
                </th>
                <th className="hidden px-3 py-3 font-semibold md:table-cell md:px-4">
                  Resumes
                </th>
                <th className="hidden px-3 py-3 font-semibold md:table-cell md:px-4">
                  Updated
                </th>
                <th className="px-3 py-3 font-semibold md:px-4">Active</th>
                <th className="px-3 py-3 text-right font-semibold md:px-4">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {query.loading && !query.data && <SkeletonRows rows={5} cols={7} />}
              {visible.map((t) => {
                const design = resolveTemplateDesign(t);
                const layoutLabel =
                  LAYOUT_LABELS[design.layout] || t.layoutStyle || "A4 Layout";
                return (
                  <tr
                    key={t._id || t.id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-3 py-3 md:px-4">
                      <div className="flex items-center gap-3">
                        <div className="hidden sm:block">
                          <TemplateThumbnail template={t} compact />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">
                            {t.name}
                          </p>
                          <p className="truncate font-mono text-xs text-slate-400">
                            {formatTemplateSlug(t.id)}
                          </p>
                          <Badge
                            tone={CATEGORY_TONES[t.category]}
                            className="mt-1 md:hidden"
                          >
                            {t.category}
                          </Badge>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-3 py-3 md:table-cell md:px-4">
                      <Badge tone={CATEGORY_TONES[t.category]}>
                        {t.category}
                      </Badge>
                    </td>
                    <td className="hidden px-3 py-3 text-xs font-medium text-slate-600 md:table-cell md:px-4">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full border border-slate-200"
                          style={{ backgroundColor: design.accent }}
                          aria-hidden="true"
                        />
                        <span>{layoutLabel}</span>
                      </div>
                    </td>
                    <td className="hidden px-3 py-3 md:table-cell md:px-4">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-700">
                        <FileText
                          className="h-3 w-3 text-slate-400"
                          aria-hidden="true"
                        />
                        {t.resumeCount ?? 0}
                      </span>
                    </td>
                    <td className="hidden px-3 py-3 text-xs text-slate-500 md:table-cell md:px-4">
                      {formatDate(t.updatedAt)}
                    </td>
                    <td className="px-3 py-3 md:px-4">
                      <Toggle
                        checked={t.isActive}
                        onChange={() => toggleActive.run(t)}
                        label={`${t.name} active`}
                        disabled={toggleActive.pending}
                      />
                    </td>
                    <td className="px-3 py-3 text-right md:px-4">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditing(t)}
                          aria-label={`Edit ${t.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">Edit</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setToDelete(t)}
                          aria-label={`Delete ${t.name}`}
                          className="text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {query.data && visible.length === 0 && (
            <EmptyState
              icon={Palette}
              title={
                templates.length
                  ? "No templates match your filters"
                  : "No templates yet"
              }
              description={
                templates.length
                  ? "Try clearing search or filter selections."
                  : "Create the first template for the catalogue."
              }
              action={
                !templates.length && (
                  <Button size="sm" onClick={() => setEditing("new")}>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    New template
                  </Button>
                )
              }
            />
          )}
        </div>

        {query.data && (
          <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
            Showing {visible.length} of {templates.length} templates
          </p>
        )}
      </Card>

      {modalOpen && (
        <TemplateFormModal
          key={modalTemplate?._id ?? modalTemplate?.id ?? "new"}
          open
          template={modalTemplate}
          templates={templates}
          busy={save.pending}
          serverErrors={save.fieldErrors}
          onClose={closeModal}
          onSubmit={(payload) => save.run(payload, modalTemplate)}
        />
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => !remove.pending && setToDelete(null)}
        onConfirm={() => remove.run(toDelete)}
        busy={remove.pending}
        title="Delete template?"
        confirmLabel="Delete template"
        danger
        message={
          <>
            Delete{" "}
            <strong className="font-semibold text-slate-900">
              {toDelete?.name}
            </strong>
            ?
            {(toDelete?.resumeCount ?? 0) > 0 && (
              <span className="mt-2 block text-xs font-medium text-amber-700">
                Note: {toDelete.resumeCount} saved resume
                {toDelete.resumeCount === 1 ? " currently uses" : "s currently use"}{" "}
                this template. Templates in active use are protected from
                deletion — toggle Active off to hide it instead.
              </span>
            )}
          </>
        }
      />
    </>
  );
};

export default TemplatesAdmin;
