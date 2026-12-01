import { Link } from "react-router-dom";

const Footer = ({ compact = false }) => {
  const year = new Date().getFullYear();

  if (compact) {
    return (
      <footer className="no-print mt-auto border-t border-slate-200/80 bg-white/70 px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            <strong className="font-semibold text-slate-700">ResumePilot</strong> · Resume Builder &amp; Resume Analyzer
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/templates" className="transition hover:text-slate-800">
              Templates
            </Link>
            <Link to="/career-assistant" className="transition hover:text-slate-800">
              Resume Analyzer
            </Link>
            <Link to="/my-resumes" className="transition hover:text-slate-800">
              My Resumes
            </Link>
            <span>&copy; {year} ResumePilot</span>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white">
                RP
              </span>
              <span className="font-display text-base font-bold tracking-tight text-slate-900">
                Resume<span className="text-brand-600">Pilot</span>
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-500">
              Build clean, ATS-friendly resumes and verify your skills against real career domain benchmarks — on web and desktop.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Product
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li>
                <Link to="/templates" className="transition hover:text-slate-900">
                  Resume Templates
                </Link>
              </li>
              <li>
                <Link to="/career-assistant" className="transition hover:text-slate-900">
                  Resume Analyzer
                </Link>
              </li>
              <li>
                <Link to="/editor/new" className="transition hover:text-slate-900">
                  Resume Editor
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Account
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li>
                <Link to="/dashboard" className="transition hover:text-slate-900">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link to="/my-resumes" className="transition hover:text-slate-900">
                  My Resumes
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition hover:text-slate-900">
                  Sign in
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {year} ResumePilot. All rights reserved.</p>
          <p>Web &amp; Desktop Resume Builder + Resume Analyzer</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
