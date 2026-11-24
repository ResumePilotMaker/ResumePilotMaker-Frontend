import { useEffect, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { ADMIN_NAV } from "./adminNav";
import { useResume } from "../../contex/resumeContext";
import { systemApi } from "../../services/platform";
import { Badge } from "../../components/common/feedback";
import {
  ROLE_LABELS,
  ROLE_TONES,
  can,
  getRole,
  initials,
} from "../../utils/roles";

const linkClass = ({ isActive }) =>
  `flex min-w-max items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm lg:min-w-0 ${
    isActive
      ? "bg-brand-50 text-brand-700"
      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
  }`;

/**
 * Step F10 — Option 2: Clean Light Sub-Sidebar Admin Shell.
 *
 * Replaces the heavy dark secondary sidebar with a crisp Clean Studio light
 * rail and connects a live `/ready` MySQL connectivity indicator (no hardcoded
 * status text).
 */
const AdminLayout = () => {
  const { user } = useResume();
  const role = getRole(user);
  const items = ADMIN_NAV.filter((item) => can(user, item.permission));
  const [dbState, setDbState] = useState("checking"); // checking | connected | error

  useEffect(() => {
    let cancelled = false;
    const probe = async () => {
      try {
        const result = await systemApi.ready();
        if (!cancelled) {
          setDbState(result?.ready ? "connected" : "error");
        }
      } catch {
        if (!cancelled) setDbState("error");
      }
    };
    probe();
    return () => {
      cancelled = true;
    };
  }, []);

  const dbMeta =
    dbState === "connected"
      ? {
          dot: "bg-emerald-500",
          text: "text-emerald-700",
          label: "MySQL Connected",
        }
      : dbState === "error"
        ? {
            dot: "bg-red-500",
            text: "text-red-600",
            label: "Database Unreachable",
          }
        : {
            dot: "bg-slate-400 animate-pulse",
            text: "text-slate-500",
            label: "Checking DB...",
          };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
            {/* Admin Identity Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-1.5 pb-3.5 pt-0.5 lg:flex-col lg:items-start">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold tracking-tight text-slate-900">
                    Admin Console
                  </p>
                  <p
                    className={`mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-medium ${dbMeta.text}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${dbMeta.dot}`}
                      aria-hidden="true"
                    />
                    {dbMeta.label}
                  </p>
                </div>
              </div>
              <Badge tone={ROLE_TONES[role]} className="shrink-0">
                {ROLE_LABELS[role]}
              </Badge>
            </div>

            {/* Management Navigation */}
            <div className="pt-3">
              <p className="hidden px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 lg:block">
                Management
              </p>
              <nav
                aria-label="Admin sections"
                className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:pb-0"
              >
                {items.map(({ to, end, label, icon: Icon }) => (
                  <NavLink key={to} to={to} end={end} className={linkClass}>
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>

            {/* Operator Footer (Desktop) */}
            <div className="mt-4 hidden border-t border-slate-100 pt-3.5 lg:block">
              <div className="flex items-center gap-2.5 px-1.5 pb-3">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user?.name || "Admin"}
                    className="h-8 w-8 shrink-0 rounded-full border border-slate-200 object-cover"
                  />
                ) : (
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                    {initials(user?.name)}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900">
                    {user?.name || "Administrator"}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {user?.email}
                  </p>
                </div>
              </div>

              <Link
                to="/templates"
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-white hover:text-slate-900"
              >
                <span>View Public Catalogue</span>
                <ExternalLink className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </aside>

        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
