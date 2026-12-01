import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Briefcase,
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
import { Select } from "../../components/common/form";
import { ConfirmDialog } from "../../components/common/Modal";
import { formatDate, jobStatus } from "./adminFormat";
import JobFormModal from "./JobFormModal";

const STATUS_OPTIONS = [
  { value: "active", label: "Active only" },
  { value: "expired", label: "Expired only" },
];

const JobsAdmin = () => {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [domain, setDomain] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null); // null | "new" | job
  const [toDelete, setToDelete] = useState(null);
  const openNew = params.get("new") === "1";

  const jobsQuery = useApiQuery(
    useCallback(
      () =>
        adminApi.listJobs({
          ...(domain ? { domain } : {}),
          include_expired: true,
        }),
      [domain],
    ),
    (d) => d.jobs,
  );
  const domainsQuery = useApiQuery(
    useCallback(() => adminApi.listDomains(), []),
    (d) => d.domains.map((x) => x.domain_name),
  );
  const domainOptions = useMemo(
    () => domainsQuery.data ?? [],
    [domainsQuery.data],
  );

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (jobsQuery.data ?? []).filter((job) => {
      const s = jobStatus(job.application_deadline);
      if (status === "active" && s.expired) return false;
      if (status === "expired" && !s.expired) return false;
      return (
        !term ||
        [
          job.job_title,
          job.company_name,
          job.city,
          ...(job.required_skills ?? []),
        ].some((v) => String(v ?? "").toLowerCase().includes(term))
      );
    });
  }, [jobsQuery.data, search, status]);

  const closeModal = () => {
    setEditing(null);
    if (openNew) setParams({}, { replace: true });
  };

  const save = useApiAction(
    useCallback(
      (payload, target) =>
        target
          ? adminApi.updateJob(target.id, payload)
          : adminApi.createJob(payload),
      [],
    ),
    {
      success: (data) => `"${data.job.job_title}" saved`,
      error: "Could not save the job circular",
      onSuccess: () => {
        closeModal();
        jobsQuery.reload();
      },
    },
  );

  const remove = useApiAction(
    useCallback((job) => adminApi.deleteJob(job.id), []),
    {
      success: "Job circular deleted",
      error: "Could not delete the job circular",
      onSuccess: () => {
        setToDelete(null);
        jobsQuery.reload();
      },
    },
  );

  const modalJob = editing && editing !== "new" ? editing : null;

  return (
    <>
      <PageHeader
        eyebrow="Career Data"
        title="Job circulars"
        description="Manage live openings matched against candidate resumes."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={jobsQuery.reload}
              aria-label="Refresh job circulars"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            <Button
              size="sm"
              onClick={() => setEditing("new")}
              disabled={!domainOptions.length}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New circular
            </Button>
          </>
        }
      />

      {jobsQuery.errorMessage && (
        <StatusMessage className="mb-4">{jobsQuery.errorMessage}</StatusMessage>
      )}

      <Card className="min-w-0 overflow-hidden">
        <div className="grid gap-3 border-b border-slate-100 p-4 md:grid-cols-[1fr_220px_160px]">
          <label className="relative block">
            <span className="sr-only">Search job circulars</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, company, or skill..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear job search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </label>
          <Select
            aria-label="Domain"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            options={domainOptions}
            placeholder="All domains"
          />
          <Select
            aria-label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={STATUS_OPTIONS}
            placeholder="Any status"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm md:min-w-[820px]">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-3 font-semibold md:px-4">Position</th>
                <th className="hidden px-3 py-3 font-semibold md:table-cell md:px-4">
                  Domain
                </th>
                <th className="hidden px-3 py-3 font-semibold md:table-cell md:px-4">
                  Skills
                </th>
                <th className="hidden px-3 py-3 font-semibold md:table-cell md:px-4">
                  Mode
                </th>
                <th className="px-3 py-3 font-semibold md:px-4">Deadline</th>
                <th className="px-3 py-3 text-right font-semibold md:px-4">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobsQuery.loading && !jobsQuery.data && (
                <SkeletonRows rows={6} cols={6} />
              )}
              {visible.map((job) => {
                const s = jobStatus(job.application_deadline);
                return (
                  <tr key={job.id} className="transition hover:bg-slate-50/70">
                    <td className="px-3 py-3 md:px-4">
                      <p className="font-semibold text-slate-900">
                        {job.job_title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {job.company_name} · {job.city}
                      </p>
                      <p className="text-xs text-slate-400 md:hidden">
                        {job.domain} · {job.work_mode}
                      </p>
                    </td>
                    <td className="hidden px-3 py-3 text-xs font-medium text-slate-600 md:table-cell md:px-4">
                      {job.domain}
                    </td>
                    <td className="hidden px-3 py-3 md:table-cell md:px-4">
                      <div className="flex max-w-64 flex-wrap gap-1">
                        {job.required_skills.slice(0, 3).map((skill) => (
                          <span
                            key={skill}
                            className="rounded bg-brand-50 px-1.5 py-0.5 text-xs font-medium text-brand-700"
                          >
                            {skill}
                          </span>
                        ))}
                        {job.required_skills.length > 3 && (
                          <span className="text-xs text-slate-400">
                            +{job.required_skills.length - 3}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="hidden px-3 py-3 text-xs text-slate-600 md:table-cell md:px-4">
                      {job.work_mode}
                    </td>
                    <td className="px-3 py-3 md:px-4">
                      <Badge tone={s.tone}>{s.label}</Badge>
                      <p className="mt-1 text-xs text-slate-400">
                        {formatDate(job.application_deadline)}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-right md:px-4">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditing(job)}
                          aria-label={`Edit ${job.job_title}`}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">Edit</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setToDelete(job)}
                          aria-label={`Delete ${job.job_title}`}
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

          {jobsQuery.data && visible.length === 0 && (
            <EmptyState
              icon={Briefcase}
              title="No job circulars found"
              description={
                jobsQuery.data.length
                  ? "Try clearing or adjusting your filters."
                  : "Publish the first job circular."
              }
              action={
                !jobsQuery.data.length && (
                  <Button size="sm" onClick={() => setEditing("new")}>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    New circular
                  </Button>
                )
              }
            />
          )}
        </div>

        {jobsQuery.data && (
          <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
            Showing {visible.length} of {jobsQuery.data.length} circulars
          </p>
        )}
      </Card>

      {(editing || openNew) && domainOptions.length > 0 && (
        <JobFormModal
          key={modalJob?.id ?? "new"}
          open
          job={modalJob}
          domains={domainOptions}
          busy={save.pending}
          serverErrors={save.fieldErrors}
          onClose={closeModal}
          onSubmit={(payload) => save.run(payload, modalJob)}
        />
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => !remove.pending && setToDelete(null)}
        onConfirm={() => remove.run(toDelete)}
        busy={remove.pending}
        title="Delete job circular?"
        confirmLabel="Delete circular"
        danger
        message={
          <>
            Permanently delete{" "}
            <strong className="font-semibold text-slate-900">
              {toDelete?.job_title}
            </strong>{" "}
            at {toDelete?.company_name}? This cannot be undone.
          </>
        }
      />
    </>
  );
};

export default JobsAdmin;
