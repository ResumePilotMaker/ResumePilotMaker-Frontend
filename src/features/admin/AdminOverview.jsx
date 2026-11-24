import { useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  FileText,
  Layers,
  Palette,
  Plus,
  RefreshCw,
  Users,
} from "lucide-react";
import { useResume } from "../../contex/resumeContext";
import { adminApi } from "../../services/platform";
import { useApiQuery } from "../../hooks/useApiQuery";
import { Button, Card, StatusMessage } from "../../components/common/ui";
import { Badge, PageHeader, StatCard } from "../../components/common/feedback";
import { PERMISSIONS, can } from "../../utils/roles";
import {
  LAYOUT_LABELS,
  normalizeTemplateMeta,
  resolveTemplateDesign,
} from "../../utils/templates";
import TemplateThumbnail from "../../components/templates/TemplateThumbnail";
import { formatDate, jobStatus } from "./adminFormat";

const noop = () => Promise.resolve({ data: null });

const CATEGORY_TONES = {
  Corporate: "blue",
  Executive: "slate",
  Tech: "violet",
  Creative: "amber",
};

const AdminOverview = () => {
  const { user } = useResume();
  const canUsers = can(user, PERMISSIONS.MANAGE_USERS);

  const templatesQuery = useApiQuery(
    useCallback(() => adminApi.listTemplates(), []),
    (d) => d,
  );
  const domains = useApiQuery(
    useCallback(() => adminApi.listDomains(), []),
    (d) => d.domains,
  );
  const jobs = useApiQuery(
    useCallback(() => adminApi.listJobs({ include_expired: true }), []),
    (d) => d.jobs,
  );
  const users = useApiQuery(
    useCallback(
      () => (canUsers ? adminApi.listUsers({ limit: 5 }) : noop()),
      [canUsers],
    ),
    (d) => d,
    { enabled: canUsers },
  );

  const templatesList = useMemo(
    () => (templatesQuery.data?.templates ?? []).map(normalizeTemplateMeta),
    [templatesQuery.data],
  );
  const platformStats = templatesQuery.data?.stats ?? null;
  const domainsList = useMemo(() => domains.data ?? [], [domains.data]);
  const jobsList = useMemo(() => jobs.data ?? [], [jobs.data]);

  const activeTemplates = templatesList.filter((t) => t.isActive).length;
  const hiddenTemplates = templatesList.length - activeTemplates;

  const skillTotal = domainsList.reduce(
    (sum, d) => sum + (d.skill_count || 0),
    0,
  );
  const highSkillTotal = domainsList.reduce(
    (sum, d) => sum + (d.high_count || 0),
    0,
  );
  const mediumSkillTotal = domainsList.reduce(
    (sum, d) => sum + (d.medium_count || 0),
    0,
  );
  const lowSkillTotal = domainsList.reduce(
    (sum, d) => sum + (d.low_count || 0),
    0,
  );

  const activeJobs = jobsList.filter(
    (j) => !jobStatus(j.application_deadline).expired,
  ).length;
  const expiredJobs = jobsList.length - activeJobs;

  const workModeCounts = useMemo(() => {
    const counts = { Remote: 0, Hybrid: 0, "On-site": 0 };
    for (const j of jobsList) {
      if (j.work_mode in counts) counts[j.work_mode] += 1;
    }
    return counts;
  }, [jobsList]);

  const topTemplates = useMemo(
    () =>
      [...templatesList]
        .sort(
          (a, b) =>
            (b.resumeCount || 0) - (a.resumeCount || 0) ||
            (b.popularity || 0) - (a.popularity || 0),
        )
        .slice(0, 5),
    [templatesList],
  );

  const topDomains = useMemo(
    () =>
      [...domainsList]
        .sort((a, b) => (b.skill_count || 0) - (a.skill_count || 0))
        .slice(0, 5),
    [domainsList],
  );

  const recentJobs = jobsList.slice(0, 6);
  const totalUsersCount = platformStats?.totalUsers ?? users.data?.total;
  const totalResumesCount =
    platformStats?.totalResumes ??
    templatesList.reduce((sum, t) => sum + (t.resumeCount || 0), 0);

  const errors = [templatesQuery, domains, jobs, users]
    .map((q) => q.errorMessage)
    .filter(Boolean);

  const reloadAll = () => {
    templatesQuery.reload();
    domains.reload();
    jobs.reload();
    if (canUsers) users.reload();
  };

  return (
    <>
      <PageHeader
        eyebrow="System Overview"
        title={`Welcome back, ${user?.name?.split(" ")[0] ?? "Admin"}`}
        description="Live database metrics across templates, career domains, job circulars, and user accounts."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={reloadAll}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </Button>
            <Link
              to="/admin/jobs?new=1"
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-brand-700"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Post Circular
            </Link>
          </>
        }
      />

      {errors.length > 0 && (
        <StatusMessage className="mb-6">{errors[0]}</StatusMessage>
      )}

      {/* Primary Live KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        <StatCard
          icon={Palette}
          label="Templates"
          value={templatesQuery.data ? templatesList.length : undefined}
          hint={
            templatesQuery.data
              ? `${activeTemplates} active · ${hiddenTemplates} hidden`
              : "Loading..."
          }
          to="/admin/templates"
        />
        <StatCard
          icon={Layers}
          tone="violet"
          label="Career Domains"
          value={domains.data ? domainsList.length : undefined}
          hint={
            domains.data
              ? `${skillTotal} skills (${highSkillTotal} High)`
              : "Loading..."
          }
          to="/admin/domains"
        />
        <StatCard
          icon={Briefcase}
          tone="emerald"
          label="Job Circulars"
          value={jobs.data ? jobsList.length : undefined}
          hint={
            jobs.data
              ? `${activeJobs} active · ${expiredJobs} expired`
              : "Loading..."
          }
          to="/admin/jobs"
        />
        <StatCard
          icon={canUsers ? Users : FileText}
          tone="amber"
          label={canUsers ? "Registered Users" : "Saved Resumes"}
          value={canUsers ? totalUsersCount : totalResumesCount}
          hint={
            templatesQuery.data
              ? `${totalResumesCount} resumes · ${platformStats?.resumesUpdatedLast7Days ?? 0} in 7d`
              : "Loading..."
          }
          to={canUsers ? "/admin/users" : "/admin/templates"}
        />
      </div>

      {/* Template Adoption & Career Domain Breakdown */}
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 2xl:grid-cols-2">
        <Card className="flex min-w-0 flex-col justify-between overflow-hidden">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900">
                  Template Usage &amp; Popularity
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Ranked by saved resumes and catalogue popularity
                </p>
              </div>
              <Link
                to="/admin/templates"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
              >
                Manage <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <ul className="divide-y divide-slate-100">
              {topTemplates.map((tpl) => {
                const design = resolveTemplateDesign(tpl);
                return (
                  <li
                    key={tpl.id}
                    className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-slate-50/70"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <TemplateThumbnail template={tpl} compact />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-sm font-bold text-slate-900">
                            {tpl.name}
                          </p>
                          <Badge tone={CATEGORY_TONES[tpl.category] || "slate"}>
                            {tpl.category}
                          </Badge>
                          {!tpl.isActive && <Badge tone="amber">Hidden</Badge>}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {LAYOUT_LABELS[design.layout] || tpl.layoutStyle} ·
                          Popularity {tpl.popularity}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold tabular-nums text-slate-900">
                        {tpl.resumeCount ?? 0}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {tpl.resumeCount === 1 ? "resume" : "resumes"}
                      </p>
                    </div>
                  </li>
                );
              })}
              {templatesQuery.data && topTemplates.length === 0 && (
                <li className="px-5 py-8 text-center text-xs text-slate-500">
                  No templates in database.
                </li>
              )}
              {!templatesQuery.data && (
                <li className="px-5 py-8 text-center text-xs text-slate-400">
                  Loading templates...
                </li>
              )}
            </ul>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-500">
            <span>Total saved resumes</span>
            <strong className="font-bold tabular-nums text-slate-800">
              {totalResumesCount}
            </strong>
          </div>
        </Card>

        <Card className="flex min-w-0 flex-col justify-between overflow-hidden">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900">
                  Career Domain Skill Benchmarks
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {skillTotal} skills across {domainsList.length} domains
                </p>
              </div>
              <Link
                to="/admin/domains"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
              >
                All domains{" "}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="space-y-4 p-5">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-rose-700">
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    High: {highSkillTotal}
                  </span>
                  <span className="flex items-center gap-1.5 text-amber-700">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    Medium: {mediumSkillTotal}
                  </span>
                  <span className="flex items-center gap-1.5 text-brand-700">
                    <span className="h-2 w-2 rounded-full bg-brand-500" />
                    Low: {lowSkillTotal}
                  </span>
                </div>
                <div className="mt-2.5 flex h-2 overflow-hidden rounded-full bg-slate-200">
                  <span
                    className="bg-rose-500 transition-all"
                    style={{
                      width: `${skillTotal ? (highSkillTotal / skillTotal) * 100 : 0}%`,
                    }}
                  />
                  <span
                    className="bg-amber-400 transition-all"
                    style={{
                      width: `${skillTotal ? (mediumSkillTotal / skillTotal) * 100 : 0}%`,
                    }}
                  />
                  <span
                    className="bg-brand-500 transition-all"
                    style={{
                      width: `${skillTotal ? (lowSkillTotal / skillTotal) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Top Benchmarked Domains
                </p>
                {topDomains.map((d) => (
                  <Link
                    key={d.domain_name}
                    to={`/admin/domains?domain=${encodeURIComponent(d.domain_name)}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 px-3.5 py-2.5 text-xs transition hover:border-brand-200 hover:bg-brand-50/40"
                  >
                    <span className="truncate font-semibold text-slate-800">
                      {d.domain_name}
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <Badge tone="red">{d.high_count} High</Badge>
                      <span className="font-mono font-semibold text-slate-500">
                        {d.skill_count}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-500">
            <span>Average skills per domain</span>
            <strong className="font-bold tabular-nums text-slate-800">
              {domainsList.length ? Math.round(skillTotal / domainsList.length) : 0}
            </strong>
          </div>
        </Card>
      </div>

      {/* Latest Job Circulars & Quick Actions */}
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="min-w-0 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Latest Job Circulars
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {workModeCounts.Remote} Remote · {workModeCounts.Hybrid} Hybrid
                · {workModeCounts["On-site"]} On-site
              </p>
            </div>
            <Link
              to="/admin/jobs"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              View all ({jobsList.length}){" "}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {recentJobs.map((job) => {
              const status = jobStatus(job.application_deadline);
              return (
                <li
                  key={job.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {job.job_title}
                      </p>
                      <Badge tone="slate">{job.work_mode}</Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {job.company_name} · {job.domain} ·{" "}
                      {(job.required_skills || []).length} skills
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <Badge tone={status.tone}>{status.label}</Badge>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {formatDate(job.application_deadline)}
                    </p>
                  </div>
                </li>
              );
            })}
            {jobs.data && recentJobs.length === 0 && (
              <li className="px-5 py-8 text-center text-xs text-slate-500">
                No job circulars yet.
              </li>
            )}
            {!jobs.data && (
              <li className="px-5 py-8 text-center text-xs text-slate-400">
                Loading...
              </li>
            )}
          </ul>
        </Card>

        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <h2 className="text-sm font-bold text-slate-900">Quick Actions</h2>
            <div className="mt-3.5 grid gap-2">
              {[
                {
                  to: "/admin/templates?new=1",
                  label: "Create Resume Template",
                  icon: Palette,
                },
                {
                  to: "/admin/domains?new=1",
                  label: "Add Career Domain",
                  icon: Layers,
                },
                {
                  to: "/admin/jobs?new=1",
                  label: "Publish Job Circular",
                  icon: Briefcase,
                },
                ...(canUsers
                  ? [
                      {
                        to: "/admin/users",
                        label: "Manage User Roles",
                        icon: Users,
                      },
                    ]
                  : []),
              ].map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-brand-200 hover:bg-brand-50/70 hover:text-brand-700"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-brand-600" aria-hidden="true" />
                    {label}
                  </span>
                  <Plus className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </Card>

          {platformStats?.usersByRole && (
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Account Breakdown
                </h2>
                <span className="text-xs font-semibold tabular-nums text-slate-500">
                  {platformStats.totalUsers} total
                </span>
              </div>
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <span className="font-medium text-slate-600">
                    Standard Users
                  </span>
                  <span className="font-bold tabular-nums text-slate-900">
                    {platformStats.usersByRole.user}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-accent-50/60 px-3 py-2">
                  <span className="font-medium text-accent-800">Admins</span>
                  <span className="font-bold tabular-nums text-accent-900">
                    {platformStats.usersByRole.admin}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-amber-50/70 px-3 py-2">
                  <span className="font-medium text-amber-800">
                    Super Admins
                  </span>
                  <span className="font-bold tabular-nums text-amber-900">
                    {platformStats.usersByRole.super_admin}
                  </span>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </>
  );
};

export default AdminOverview;
