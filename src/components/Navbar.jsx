import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Layers,
  LayoutDashboard,
  Menu,
  Radar,
  X,
} from "lucide-react";
import { useResume } from "../contex/resumeContext";
import UserMenu from "./UserMenu";

const navItemClass = ({ isActive }) =>
  `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? "bg-brand-50 font-semibold text-brand-700"
      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
  }`;

/**
 * Clean Studio public top navigation bar (used on the landing page, auth
 * screens, and public template gallery for signed-out visitors).
 */
const Navbar = () => {
  const navigate = useNavigate();
  const { logout, isAuthenticated, user } = useResume();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate("/login");
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <Link
          to="/"
          onClick={closeMenu}
          aria-label="ResumePilot Home"
          className="flex items-center gap-2.5 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20 rounded-lg"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold tracking-tight text-white shadow-2xs">
            RP
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900">
            Resume<span className="text-brand-600">Pilot</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          <NavLink to="/" end className={navItemClass}>
            Home
          </NavLink>
          <NavLink to="/templates" className={navItemClass}>
            <Layers className="h-4 w-4" aria-hidden="true" />
            Templates
          </NavLink>
          <NavLink to="/career-assistant" className={navItemClass}>
            <Radar className="h-4 w-4" aria-hidden="true" />
            Resume Analyzer
          </NavLink>
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2 md:flex">
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white shadow-2xs transition hover:bg-brand-700"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                Workspace
              </Link>
              <div className="ml-1 border-l border-slate-200 pl-2">
                <UserMenu user={user} onLogout={handleLogout} onNavigate={closeMenu} />
              </div>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs transition hover:bg-brand-700"
              >
                Get started
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 md:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="public-mobile-nav"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {menuOpen && (
        <div
          id="public-mobile-nav"
          className="border-t border-slate-200 bg-white px-4 pb-4 pt-3 shadow-lg md:hidden"
        >
          <div className="flex flex-col gap-1">
            <NavLink to="/" end onClick={closeMenu} className={navItemClass}>
              Home
            </NavLink>
            <NavLink to="/templates" onClick={closeMenu} className={navItemClass}>
              <Layers className="h-4 w-4" aria-hidden="true" />
              Templates
            </NavLink>
            <NavLink to="/career-assistant" onClick={closeMenu} className={navItemClass}>
              <Radar className="h-4 w-4" aria-hidden="true" />
              Resume Analyzer
            </NavLink>
          </div>

          <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={closeMenu}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Open Workspace
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  onClick={closeMenu}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Get started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
