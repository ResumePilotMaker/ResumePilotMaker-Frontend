import { useCallback } from "react";
import { Link } from "react-router-dom";
import { FaArrowRight, FaBriefcase, FaLayerGroup, FaPalette, FaPlus, FaUsers } from "react-icons/fa";
import { useResume } from "../../contex/resumeContext";
import { adminApi } from "../../services/platform";
import { useApiQuery } from "../../hooks/useApiQuery";
import { Card, StatusMessage } from "../../components/common/ui";
import { Badge, PageHeader, StatCard } from "../../components/common/feedback";
import { PERMISSIONS, can } from "../../utils/roles";
import { formatDate, jobStatus } from "./adminFormat";

const noop = () => Promise.resolve({ data: null });

const AdminOverview = () => {
  const { user } = useResume();
  const canUsers = can(user, PERMISSIONS.MANAGE_USERS);

  const templates = useApiQuery(useCallback(() => adminApi.listTemplates(), []), (d) => d.templates);
  const domains = useApiQuery(useCallback(() => adminApi.listDomains(), []), (d) => d.domains);
  const jobs = useApiQuery(useCallback(() => adminApi.listJobs(), []), (d) => d.jobs);
  const users = useApiQuery(
    useCallback(() => (canUsers ? adminApi.listUsers({ limit: 5 }) : noop()), [canUsers]),
    (d) => d,
    { enabled: canUsers },
  );

  const activeTemplates = templates.data?.filter((t) => t.isActive).length;
  const skillTotal = domains.data?.reduce((sum, d) => sum + d.skill_count, 0);
  const activeJobs = jobs.data?.filter((j) => !jobStatus(j.application_deadline).expired).length;
  const errors = [templates, domains, jobs, users].map((q) => q.errorMessage).filter(Boolean);

  const recentJobs = (jobs.data ?? []).slice(0, 5);

  return (
    <>
      <PageHeader
        eyebrow="Admin console"
        title={`Welcome back, ${user?.name?.split(" ")[0] ?? "admin"}`}
        description="Manage the template catalogue, career domains and job circulars that power ResumePilot."
      />
      {errors.length > 0 && <StatusMessage className="mb-6">{errors[0]}</StatusMessage>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={FaPalette} label="Templates" value={templates.data?.length} hint={templates.data ? `${activeTemplates} active` : "Loading…"} to="/admin/templates" />
        <StatCard icon={FaLayerGroup} tone="violet" label="Domains" value={domains.data?.length} hint={domains.data ? `${skillTotal} benchmark skills` : "Loading…"} to="/admin/domains" />
        <StatCard icon={FaBriefcase} tone="emerald" label="Job circulars" value={jobs.data?.length} hint={jobs.data ? `${activeJobs} accepting applications` : "Loading…"} to="/admin/jobs" />
        {canUsers ? (
          <StatCard icon={FaUsers} tone="amber" label="Users" value={users.data?.total} hint="Manage roles & access" to="/admin/users" />
        ) : (
          <StatCard icon={FaUsers} tone="amber" label="Your role" value="Admin" hint="User management is super-admin only" />
        )}
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-bold text-slate-900">Latest job circulars</h2>
            <Link to="/admin/jobs" className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:underline">
              View all <FaArrowRight className="text-xs" />
            </Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {recentJobs.map((job) => {
              const status = jobStatus(job.application_deadline);
              return (
                <li key={job.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">{job.job_title}</p>
                    <p className="truncate text-xs text-slate-500">{job.company_name} · {job.domain}</p>
                  </div>
                  <div className="text-right">
                    <Badge tone={status.tone}>{status.label}</Badge>
                    <p className="mt-1 text-xs text-slate-400">{formatDate(job.application_deadline)}</p>
                  </div>
                </li>
              );
            })}
            {jobs.data && recentJobs.length === 0 && <li className="px-5 py-8 text-center text-sm text-slate-500">No job circulars yet.</li>}
            {!jobs.data && <li className="px-5 py-8 text-center text-sm text-slate-400">Loading…</li>}
          </ul>
        </Card>

        <Card className="p-5">
          <h2 className="font-bold text-slate-900">Quick actions</h2>
          <div className="mt-4 grid gap-2">
            {[
              { to: "/admin/templates?new=1", label: "Add a template", icon: FaPalette },
              { to: "/admin/domains?new=1", label: "Create a domain", icon: FaLayerGroup },
              { to: "/admin/jobs?new=1", label: "Post a job circular", icon: FaBriefcase },
            ].map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700">
                <span className="flex items-center gap-3"><Icon className="text-slate-400" /> {label}</span>
                <FaPlus className="text-xs" />
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
};

export default AdminOverview;
