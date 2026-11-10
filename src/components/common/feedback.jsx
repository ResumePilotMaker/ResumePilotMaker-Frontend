import { FaInbox, FaLock, FaSpinner } from "react-icons/fa";
import { Link } from "react-router-dom";

const TONES = {
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  blue: "bg-blue-50 text-blue-700 ring-blue-200",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  violet: "bg-violet-50 text-violet-700 ring-violet-200",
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
    <FaSpinner className="animate-spin" aria-hidden="true" />
    <span>{label}</span>
  </span>
);

/** Placeholder rows while a table loads. */
export const SkeletonRows = ({ rows = 5, cols = 4 }) =>
  Array.from({ length: rows }, (_, r) => (
    <tr key={r} className="animate-pulse">
      {Array.from({ length: cols }, (_, c) => (
        <td key={c} className="px-4 py-3.5">
          <span className="block h-3.5 rounded bg-slate-200" style={{ width: `${50 + ((r + c) % 4) * 12}%` }} />
        </td>
      ))}
    </tr>
  ));

export const EmptyState = ({ icon: Icon = FaInbox, title, description, action }) => (
  <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
    <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl text-slate-400">
      <Icon aria-hidden="true" />
    </span>
    <h3 className="text-base font-bold text-slate-800">{title}</h3>
    {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

/** Title row used at the top of every account/admin page. */
export const PageHeader = ({ eyebrow, title, description, actions }) => (
  <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div>
      {eyebrow && <p className="text-xs font-bold uppercase tracking-wider text-blue-600">{eyebrow}</p>}
      <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
      {description && <p className="mt-1.5 max-w-2xl text-sm text-slate-500">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

export const StatCard = ({ icon: Icon, label, value, hint, tone = "blue", to }) => {
  const toneClass = {
    blue: "from-blue-500 to-indigo-600",
    emerald: "from-emerald-500 to-teal-600",
    amber: "from-amber-500 to-orange-600",
    violet: "from-violet-500 to-fuchsia-600",
  }[tone];
  const body = (
    <div className="flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br text-lg text-white shadow-md ${toneClass}`}>
        <Icon aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className="mt-0.5 text-2xl font-black text-slate-900">{value ?? "—"}</p>
        {hint && <p className="mt-0.5 truncate text-xs text-slate-500">{hint}</p>}
      </div>
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
};

export const AccessDenied = ({ message = "You do not have permission to view this page." }) => (
  <EmptyState
    icon={FaLock}
    title="Access denied"
    description={message}
    action={
      <Link to="/dashboard" className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
        Back to dashboard
      </Link>
    }
  />
);
