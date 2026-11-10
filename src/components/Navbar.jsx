import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useResume } from "../contex/resumeContext";
import {
  FaEdit,
  FaFileAlt,
  FaHome,
  FaPalette,
  FaUser,
  FaUserPlus,
  FaBars,
  FaTimes,
  FaChartLine,
  FaBriefcase,
} from "react-icons/fa";
import UserMenu from "./UserMenu";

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
    <nav className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" onClick={closeMenu} title="Home" aria-label="Home" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-blue-600 to-indigo-600 shadow-md">
            <span className="text-white font-black text-xl">RP</span>
          </div>
          <span className="text-xl font-black text-slate-800 tracking-tight">
            Resume<span className="text-blue-600">Pilot</span>
          </span>
        </Link>
        <button
          type="button"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          {menuOpen ? <FaTimes /> : <FaBars />}
        </button>
        <div
          id="primary-navigation"
          className={`${menuOpen ? "flex" : "hidden"} absolute left-0 right-0 top-16 flex-col gap-2 border-b border-slate-200 bg-white p-4 shadow-lg md:static md:flex md:flex-row md:items-center md:border-0 md:bg-transparent md:p-0 md:shadow-none`}
        >
          <Link to="/" onClick={closeMenu}>
            <span className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
              <FaHome className="text-lg" />
              <span className="md:hidden lg:inline">Home</span>
            </span>
          </Link>
          <Link to="/templates" onClick={closeMenu} title="Templates" aria-label="Templates">
            <span className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
              <FaPalette className="text-lg" />
              <span className="md:hidden lg:inline">Templates</span>
            </span>
          </Link>
          {isAuthenticated && (
            <>
              <Link to="/dashboard" onClick={closeMenu} title="Dashboard" aria-label="Dashboard">
                <span className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
                  <FaChartLine className="text-lg" />
                  <span className="md:hidden lg:inline">Dashboard</span>
                </span>
              </Link>
              <Link to="/career-assistant" onClick={closeMenu} title="Career Assistant" aria-label="Career Assistant">
                <span className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
                  <FaBriefcase className="text-lg" />
                  <span className="md:hidden lg:inline">Career Assistant</span>
                </span>
              </Link>
              {/* Must be the absolute "/my-resumes": the previous value was
                  relative AND singular, so it resolved against the current URL
                  and fell through to the not-found route. */}
              <Link
                to="/my-resumes"
                onClick={closeMenu} title="My Resumes" aria-label="My Resumes"
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <FaFileAlt className="text-lg" />
                <span className="md:hidden lg:inline">My Resumes</span>
              </Link>
              {/* No ?template= here, so the editor falls back to the default
                  design; the picker in the editor can change it afterwards. */}
              <Link
                to="/editor/new"
                onClick={closeMenu} title="New Resume" aria-label="New Resume"
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                <FaEdit className="text-lg" />
                <span className="md:hidden lg:inline">New Resume</span>
              </Link>
            </>
          )}
          {isAuthenticated ? (
            <div className="flex items-center gap-2 md:border-l md:border-slate-200 md:pl-2">
              <UserMenu user={user} onLogout={handleLogout} onNavigate={closeMenu} />
            </div>
          ) : (
            <>
              <Link
                to="/login"
                onClick={closeMenu} title="Login" aria-label="Login"
                className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                <FaUser className="text-lg" />
                <span className="md:hidden lg:inline">Login</span>
              </Link>
              <Link
                to="/register"
                onClick={closeMenu} title="Register" aria-label="Register"
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                <FaUserPlus className="text-lg" />
                <span className="md:hidden lg:inline">Register</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
