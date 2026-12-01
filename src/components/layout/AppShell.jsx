import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  FileText,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Radar,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { useResume } from "../../contex/resumeContext";
import { PERMISSIONS, ROLE_LABELS, can, getRole, initials } from "../../utils/roles";
import UserMenu from "../UserMenu";
import Footer from "../Footer";

const WORKSPACE_NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/my-resumes", label: "My Resumes", icon: FileText },
  { to: "/templates", label: "Templates", icon: Layers },
  { to: "/career-assistant", label: "Resume Analyzer", icon: Radar },
];

const ROUTE_TITLES = [
  { prefix: "/dashboard", label: "Dashboard" },
  { prefix: "/my-resumes", label: "My Resumes" },
  { prefix: "/templates", label: "Templates" },
  { prefix: "/career-assistant", label: "Resume Analyzer" },
  { prefix: "/editor", label: "Resume Editor" },
  { prefix: "/profile", label: "Profile & Settings" },
  { prefix: "/admin/templates", label: "Admin · Templates" },
  { prefix: "/admin/domains", label: "Admin · Domains & Skills" },
  { prefix: "/admin/jobs", label: "Admin · Job Circulars" },
  { prefix: "/admin/users", label: "Admin · Users" },
  { prefix: "/admin", label: "Admin Console" },
];

/**
 * Clean Studio (Option 1) signed-in workspace shell.
 *
 * Provides a calm white collapsible left sidebar, a thin sticky top utility bar
 * with breadcrumbs + quick actions, and a slide-over mobile navigation drawer.
 * Automatically starts compact on `/editor/*` to maximize A4 editing width.
 */
const AppShell = ({ children }) => {
  const { user, logout } = useResume();
  const location = useLocation();
  const navigate = useNavigate();

  const isEditorRoute = location.pathname.startsWith("/editor");
  const isAnalyzerRoute = location.pathname.startsWith("/career-assistant");
  const [collapseOverride, setCollapseOverride] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Editor starts compact so the side-by-side preview gets full width; user can
  // expand/collapse manually at any time.
  const collapsed = collapseOverride ?? isEditorRoute;

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  const pageLabel = useMemo(() => {
    const match = ROUTE_TITLES.find((r) => location.pathname.startsWith(r.prefix));
    return match?.label || "Workspace";
  }, [location.pathname]);

  const showAdmin = can(user, PERMISSIONS.ADMIN_CONSOLE);
  const role = getRole(user);

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate("/login");
  };

  const navLinkClass = ({ isActive }, isCompact) =>
    `group flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isCompact ? "justify-center px-2" : ""
    } ${
      isActive
        ? "bg-brand-50 font-semibold text-brand-700"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  const renderNavSections = (isCompact, onNavigate) => (
    <div className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-4">
      <div className="space-y-6">
        <div>
          {!isCompact && (
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Workspace
            </p>
          )}
          <nav aria-label="Workspace navigation" className="space-y-1">
            {WORKSPACE_NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={onNavigate}
                title={isCompact ? label : undefined}
                className={(state) => navLinkClass(state, isCompact)}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                {!isCompact && <span className="truncate">{label}</span>}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="border-t border-slate-100 pt-4">
          {!isCompact && (
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Account
            </p>
          )}
          <nav aria-label="Account navigation" className="space-y-1">
            <NavLink
              to="/profile"
              onClick={onNavigate}
              title={isCompact ? "Profile & Settings" : undefined}
              className={(state) => navLinkClass(state, isCompact)}
            >
              <User className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              {!isCompact && <span className="truncate">Profile &amp; Settings</span>}
            </NavLink>
            {showAdmin && (
              <NavLink
                to="/admin"
                onClick={onNavigate}
                title={isCompact ? "Admin Console" : undefined}
                className={(state) => navLinkClass(state, isCompact)}
              >
                <ShieldCheck className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                {!isCompact && <span className="truncate">Admin Console</span>}
              </NavLink>
            )}
          </nav>
        </div>
      </div>

      {/* Sidebar Bottom User Strip */}
      <div className="mt-6 border-t border-slate-100 pt-3">
        <div
          className={`flex items-center gap-2.5 rounded-lg p-1.5 ${
            isCompact ? "justify-center" : ""
          }`}
        >
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user?.name || "Profile"}
              className="h-8 w-8 shrink-0 rounded-full border border-slate-200 object-cover"
            />
          ) : (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
              {initials(user?.name)}
            </span>
          )}
          {!isCompact && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900">
                {user?.name || "Account"}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                {ROLE_LABELS[role]}
              </p>
            </div>
          )}
          {!isCompact && (
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        className={`no-print hidden shrink-0 border-r border-slate-200 bg-white transition-[width] duration-200 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col ${
          collapsed ? "w-[68px]" : "w-60"
        }`}
      >
        <div
          className={`flex h-14 items-center border-b border-slate-200 px-3 ${
            collapsed ? "justify-center" : "justify-between"
          }`}
        >
          <Link
            to="/dashboard"
            aria-label="ResumePilot Dashboard"
            className="flex items-center gap-2.5 overflow-hidden rounded-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold tracking-tight text-white">
              RP
            </span>
            {!collapsed && (
              <span className="font-display truncate text-base font-bold tracking-tight text-slate-900">
                Resume<span className="text-brand-600">Pilot</span>
              </span>
            )}
          </Link>

          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapseOverride(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center border-b border-slate-100 py-2">
            <button
              type="button"
              onClick={() => setCollapseOverride(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {renderNavSections(collapsed, undefined)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-70 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile workspace navigation"
            className="relative z-10 flex h-full w-72 max-w-[82vw] flex-col border-r border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white">
                  RP
                </span>
                <span className="font-display text-base font-bold tracking-tight text-slate-900">
                  Resume<span className="text-brand-600">Pilot</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavSections(false, () => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Studio Top Utility Bar */}
        <header className="no-print sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-sm">
              <Link
                to="/"
                className="hidden text-slate-400 transition hover:text-slate-700 sm:inline"
              >
                ResumePilot
              </Link>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-semibold text-slate-900">{pageLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isAnalyzerRoute && (
              <Link
                to="/career-assistant"
                className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 sm:inline-flex"
              >
                <Radar className="h-3.5 w-3.5 text-accent-600" aria-hidden="true" />
                Analyze Resume
              </Link>
            )}
            {!isEditorRoute && (
              <Link
                to="/editor/new"
                aria-label="New Resume"
                title="New Resume"
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-brand-700"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">New Resume</span>
              </Link>
            )}
            <div className="ml-1 border-l border-slate-200 pl-2">
              <UserMenu user={user} onLogout={handleLogout} />
            </div>
          </div>
        </header>

        <div className="flex-1">{children}</div>
        <Footer compact />
      </div>
    </div>
  );
};

export default AppShell;
