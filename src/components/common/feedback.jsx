import { Inbox, Loader2, Lock } from "lucide-react";
import { Link } from "react-router-dom";

const TONES = {
  slate: "bg-slate-100 text-slate-700 ring-slate-200/80",
  blue: "bg-brand-50 text-brand-700 ring-brand-200/80",
  indigo: "bg-accent-50 text-accent-700 ring-accent-200/80",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
  amber: "bg-amber-50 text-amber-800 ring-amber-200/80",
  red: "bg-red-50 text-red-700 ring-red-200/80",
  violet: "bg-violet-50 text-violet-700 ring-violet-200/80",
};

export const Badge = ({ tone = "slate", children, className = "" }) => (
  <span
    className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${TONES[tone] ?? TONES.slate} ${className}`}
  >
    {children}
  </span>
);

export const Spinner = ({ label = "Loading", className = "" }) => (
  <span role="status" className={`inline-flex items-center gap-2 text-sm text-slate-500 ${className}`}>
    <Loader2 className="h-4 w-4 animate-spin text-brand-600" aria-hidden="true" />
    <span>{label}</span>
  </span>
);

/** Placeholder rows while a table loads. */
export const SkeletonRows = ({ rows = 5, cols = 4 }) =>
  Array.from({ length: rows }, (_, r) => (
    <tr key={r} className="animate-pulse">
      {Array.from({ length: cols }, (_, c) => (
        <td key={c} className="px-4 py-3.5">
          <span
            className="block h-3.5 rounded bg-slate-200"
            style={{ width: `${50 + ((r + c) % 4) * 12}%` }}
          />
        </td>
      ))}
    </tr>
  ));

export const EmptyState = ({ icon: Icon = Inbox, title, description, action }) => (
  <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
    <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
      <Icon className="h-5 w-5" aria-hidden="true" />
    </span>
    <h3 className="text-base font-semibold text-slate-900">{title}</h3>
    {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

/** Clean Studio page header used consistently across workspace & admin screens. */
export const PageHeader = ({ eyebrow, title, description, actions }) => (
  <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div>
      {eyebrow && (
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          {eyebrow}
        </p>
      )}
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.75rem]">
        {title}
      </h1>
      {description && (
        <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>
      )}
    </div>
    {actions && (
      <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
    )}
  </div>
);

export const StatCard = ({ icon: Icon, label, value, hint, tone = "blue", to }) => {
  const toneClass = {
    blue: "bg-brand-50 text-brand-600 ring-brand-100",
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    amber: "bg-amber-50 text-amber-600 ring-amber-100",
    violet: "bg-accent-50 text-accent-600 ring-accent-100",
  }[tone] ?? "bg-brand-50 text-brand-600 ring-brand-100";

  const body = (
    <div className="flex h-full items-start gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-slate-300 hover:shadow-sm">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${toneClass}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{value ?? "—"}</p>
        {hint && <p className="mt-0.5 truncate text-xs text-slate-500">{hint}</p>}
      </div>
    </div>
  );
  return to ? <Link to={to} className="block h-full">{body}</Link> : body;
};

export const AccessDenied = ({ message = "You do not have permission to view this page." }) => (
  <EmptyState
    icon={Lock}
    title="Access denied"
    description={message}
    action={
      <Link
        to="/dashboard"
        className="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
      >
        Back to dashboard
      </Link>
    }
  />
);
