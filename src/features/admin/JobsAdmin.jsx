import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FaBriefcase, FaEdit, FaPlus, FaSearch, FaSyncAlt } from "react-icons/fa";
import { adminApi } from "../../services/platform";
import { useApiQuery } from "../../hooks/useApiQuery";
import { useApiAction } from "../../hooks/useApiAction";
import { Button, Card, StatusMessage } from "../../components/common/ui";
import { Badge, EmptyState, PageHeader, SkeletonRows } from "../../components/common/feedback";
import { Select } from "../../components/common/form";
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
  const openNew = params.get("new") === "1";

  const jobsQuery = useApiQuery(
    useCallback(() => adminApi.listJobs({ ...(domain ? { domain } : {}), include_expired: true }), [domain]),
    (d) => d.jobs,
  );
  const domainsQuery = useApiQuery(useCallback(() => adminApi.listDomains(), []), (d) => d.domains.map((x) => x.domain_name));
  const domainOptions = useMemo(() => domainsQuery.data ?? [], [domainsQuery.data]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (jobsQuery.data ?? []).filter((job) => {
      const s = jobStatus(job.application_deadline);
      if (status === "active" && s.expired) return false;
      if (status === "expired" && !s.expired) return false;
      return !term || [job.job_title, job.company_name, job.city, ...(job.required_skills ?? [])].some((v) => String(v ?? "").toLowerCase().includes(term));
    });
  }, [jobsQuery.data, search, status]);

  const closeModal = () => {
    setEditing(null);
    if (openNew) setParams({}, { replace: true });
  };

  const save = useApiAction(
    useCallback((payload, target) => (target ? adminApi.updateJob(target.id, payload) : adminApi.createJob(payload)), []),
    {
      success: (data) => `"${data.job.job_title}" saved`,
      error: "Could not save the job circular",
      onSuccess: () => {
        closeModal();
        jobsQuery.reload();
      },
    },
  );

  const modalJob = editing && editing !== "new" ? editing : null;

  return (
    <>
      <PageHeader
        eyebrow="Career data"
        title="Job circulars"
        description="Openings matched against candidate CVs. Expired circulars are removed automatically after their deadline."
        actions={
          <>
            <Button variant="secondary" onClick={jobsQuery.reload} aria-label="Refresh job circulars"><FaSyncAlt /></Button>
            <Button onClick={() => setEditing("new")} disabled={!domainOptions.length}><FaPlus /> New circular</Button>
          </>
        }
      />
      {jobsQuery.errorMessage && <StatusMessage className="mb-4">{jobsQuery.errorMessage}</StatusMessage>}

      <Card>
        <div className="grid gap-3 border-b border-slate-100 p-4 md:grid-cols-[1fr_220px_160px]">
          <label className="relative">
            <span className="sr-only">Search job circulars</span>
            <FaSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title, company or skill" className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100" />
          </label>
          <Select aria-label="Domain" value={domain} onChange={(e) => setDomain(e.target.value)} options={domainOptions} placeholder="All domains" />
          <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} options={STATUS_OPTIONS} placeholder="Any status" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm md:min-w-[860px]">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-3 md:px-4 font-semibold">Position</th>
                <th className="hidden md:table-cell px-3 py-3 md:px-4 font-semibold">Domain</th>
                <th className="hidden md:table-cell px-3 py-3 md:px-4 font-semibold">Skills</th>
                <th className="hidden md:table-cell px-3 py-3 md:px-4 font-semibold">Mode</th>
                <th className="px-3 py-3 md:px-4 font-semibold">Deadline</th>
                <th className="px-3 py-3 md:px-4"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobsQuery.loading && !jobsQuery.data && <SkeletonRows rows={6} cols={6} />}
              {visible.map((job) => {
                const s = jobStatus(job.application_deadline);
                return (
                  <tr key={job.id} className="transition hover:bg-slate-50/70">
                    <td className="px-3 py-3 md:px-4">
                      <p className="font-semibold text-slate-800">{job.job_title}</p>
                      <p className="text-xs text-slate-500">{job.company_name} · {job.city}</p>
                      <p className="text-xs text-slate-400 md:hidden">{job.domain} · {job.work_mode}</p>
                    </td>
                    <td className="hidden md:table-cell px-3 py-3 md:px-4 text-slate-600">{job.domain}</td>
                    <td className="hidden md:table-cell px-3 py-3 md:px-4">
                      <div className="flex max-w-64 flex-wrap gap-1">
                        {job.required_skills.slice(0, 3).map((skill) => <span key={skill} className="rounded bg-blue-50 px-1.5 py-0.5 text-xs font-medium text-blue-700">{skill}</span>)}
                        {job.required_skills.length > 3 && <span className="text-xs text-slate-400">+{job.required_skills.length - 3}</span>}
                      </div>
                    </td>
                    <td className="hidden md:table-cell px-3 py-3 md:px-4 text-slate-600">{job.work_mode}</td>
                    <td className="px-3 py-3 md:px-4">
                      <Badge tone={s.tone}>{s.label}</Badge>
                      <p className="mt-1 text-xs text-slate-400">{formatDate(job.application_deadline)}</p>
                    </td>
                    <td className="px-3 py-3 md:px-4 text-right">
                      <Button variant="ghost" onClick={() => setEditing(job)} aria-label={`Edit ${job.job_title}`}><FaEdit /> <span className="hidden sm:inline">Edit</span></Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {jobsQuery.data && visible.length === 0 && (
            <EmptyState
              icon={FaBriefcase}
              title="No job circulars found"
              description={jobsQuery.data.length ? "Try different filters." : "Publish the first job circular."}
              action={!jobsQuery.data.length && <Button onClick={() => setEditing("new")}><FaPlus /> New circular</Button>}
            />
          )}
        </div>
        {jobsQuery.data && (
          <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">Showing {visible.length} of {jobsQuery.data.length} circulars</p>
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
    </>
  );
};

export default JobsAdmin;
