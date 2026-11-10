import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FaEdit, FaPalette, FaPlus, FaSearch, FaSyncAlt } from "react-icons/fa";
import { adminApi } from "../../services/platform";
import { useApiQuery } from "../../hooks/useApiQuery";
import { useApiAction } from "../../hooks/useApiAction";
import { Button, Card, StatusMessage } from "../../components/common/ui";
import { Badge, EmptyState, PageHeader, SkeletonRows } from "../../components/common/feedback";
import { Select, Toggle } from "../../components/common/form";
import { TEMPLATE_CATEGORIES, formatDate } from "./adminFormat";
import TemplateFormModal from "./TemplateFormModal";

const CATEGORY_TONES = { Corporate: "blue", Executive: "slate", Tech: "violet", Creative: "amber" };

const TemplatesAdmin = () => {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null); // null | "new" | template
  const openNew = params.get("new") === "1";

  const query = useApiQuery(useCallback(() => adminApi.listTemplates(), []), (d) => d.templates);
  const templates = useMemo(() => query.data ?? [], [query.data]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return templates.filter(
      (t) =>
        (!term || [t.name, t.id, t.description, ...(t.tags ?? [])].some((v) => String(v ?? "").toLowerCase().includes(term))) &&
        (!category || t.category === category) &&
        (!status || (status === "active" ? t.isActive : !t.isActive)),
    );
  }, [templates, search, category, status]);

  const closeModal = () => {
    setEditing(null);
    if (openNew) setParams({}, { replace: true });
  };

  const save = useApiAction(
    useCallback((payload, target) => (target ? adminApi.updateTemplate(target.id, payload) : adminApi.createTemplate(payload)), []),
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
    useCallback((template) => adminApi.updateTemplate(template.id, { isActive: !template.isActive }), []),
    {
      success: (data) => `"${data.template.name}" is now ${data.template.isActive ? "active" : "hidden"}`,
      error: "Could not change the status",
      onSuccess: () => query.reload(),
    },
  );

  const modalTemplate = editing && editing !== "new" ? editing : null;
  const modalOpen = Boolean(editing) || openNew;

  return (
    <>
      <PageHeader
        eyebrow="Content"
        title="Templates"
        description="Resume designs shown in the public catalogue. Changes are saved directly to the database."
        actions={
          <>
            <Button variant="secondary" onClick={query.reload} aria-label="Refresh templates"><FaSyncAlt /></Button>
            <Button onClick={() => setEditing("new")}><FaPlus /> New template</Button>
          </>
        }
      />
      {query.errorMessage && <StatusMessage className="mb-4">{query.errorMessage}</StatusMessage>}

      <Card>
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-[1fr_180px_160px]">
          <label className="relative">
            <span className="sr-only">Search templates</span>
            <FaSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, slug or tag" className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100" />
          </label>
          <Select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} options={TEMPLATE_CATEGORIES} placeholder="All categories" />
          <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} options={[{ value: "active", label: "Active" }, { value: "hidden", label: "Hidden" }]} placeholder="Any status" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm md:min-w-[760px]">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-3 md:px-4 font-semibold">Template</th>
                <th className="hidden md:table-cell px-3 py-3 md:px-4 font-semibold">Category</th>
                <th className="hidden md:table-cell px-3 py-3 md:px-4 font-semibold">Tags</th>
                <th className="hidden md:table-cell px-3 py-3 md:px-4 font-semibold">Popularity</th>
                <th className="hidden md:table-cell px-3 py-3 md:px-4 font-semibold">Updated</th>
                <th className="px-3 py-3 md:px-4 font-semibold">Active</th>
                <th className="px-3 py-3 md:px-4"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {query.loading && !query.data && <SkeletonRows rows={5} cols={7} />}
              {visible.map((t) => (
                <tr key={t._id} className="transition hover:bg-slate-50/70">
                  <td className="px-3 py-3 md:px-4">
                    <p className="font-semibold text-slate-800">{t.name}</p>
                    <p className="font-mono text-xs text-slate-400">{t.id}</p>
                    <Badge tone={CATEGORY_TONES[t.category]} className="mt-1 md:hidden">{t.category}</Badge>
                  </td>
                  <td className="hidden md:table-cell px-3 py-3 md:px-4"><Badge tone={CATEGORY_TONES[t.category]}>{t.category}</Badge></td>
                  <td className="hidden md:table-cell px-3 py-3 md:px-4">
                    <div className="flex max-w-56 flex-wrap gap-1">
                      {(t.tags ?? []).slice(0, 3).map((tag) => <span key={tag} className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">{tag}</span>)}
                      {(t.tags?.length ?? 0) > 3 && <span className="text-xs text-slate-400">+{t.tags.length - 3}</span>}
                    </div>
                  </td>
                  <td className="hidden md:table-cell px-3 py-3 md:px-4 tabular-nums text-slate-600">{t.popularity}</td>
                  <td className="hidden md:table-cell px-3 py-3 md:px-4 text-slate-500">{formatDate(t.updatedAt)}</td>
                  <td className="px-3 py-3 md:px-4">
                    <Toggle checked={t.isActive} onChange={() => toggleActive.run(t)} label={`${t.name} active`} disabled={toggleActive.pending} />
                  </td>
                  <td className="px-3 py-3 md:px-4 text-right">
                    <Button variant="ghost" onClick={() => setEditing(t)} aria-label={`Edit ${t.name}`}><FaEdit /> <span className="hidden sm:inline">Edit</span></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {query.data && visible.length === 0 && (
            <EmptyState
              icon={FaPalette}
              title={templates.length ? "No templates match your filters" : "No templates yet"}
              description={templates.length ? "Try a different search or clear the filters." : "Create the first template for the catalogue."}
              action={!templates.length && <Button onClick={() => setEditing("new")}><FaPlus /> New template</Button>}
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
          key={modalTemplate?._id ?? "new"}
          open
          template={modalTemplate}
          templates={templates}
          busy={save.pending}
          serverErrors={save.fieldErrors}
          onClose={closeModal}
          onSubmit={(payload) => save.run(payload, modalTemplate)}
        />
      )}
    </>
  );
};

export default TemplatesAdmin;
