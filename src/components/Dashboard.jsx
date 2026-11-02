import { useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaBriefcase,
  FaCheckCircle,
  FaEdit,
  FaFileAlt,
  FaPalette,
  FaPlus,
  FaSearch,
  FaUserCircle,
} from "react-icons/fa";
import { useResume } from "../contex/resumeContext";
import { Card, Button } from "./common/ui";
import { resolveTemplate, TEMPLATES } from "../utils/templates";

const formatDate = (value) => {
  if (!value) return "Not updated yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not updated yet";
  return `Updated ${date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })}`;
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, resumes, templates, isAuthenticated, authchecked } = useResume();

  useEffect(() => {
    if (authchecked && !isAuthenticated) {
      navigate("/login", { replace: true, state: { from: "/dashboard" } });
    }
  }, [authchecked, isAuthenticated, navigate]);

  const profileCompletion = useMemo(() => {
    const checks = [
      Boolean(user?.name),
      Boolean(user?.email),
      resumes.length > 0,
      resumes.some((resume) => Boolean(resume.personalInfo?.role)),
      resumes.some((resume) => Boolean(resume.skills)),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [resumes, user]);

  const recentResumes = useMemo(
    () =>
      [...resumes]
        .sort(
          (a, b) =>
            new Date(b.updatedAt || b.createdAt || 0) -
            new Date(a.updatedAt || a.createdAt || 0),
        )
        .slice(0, 3),
    [resumes],
  );
  const templateCount = templates.length || Object.keys(TEMPLATES).length;

  if (!authchecked || !isAuthenticated) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
            Your workspace
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
            Welcome back, {user?.name?.split(" ")[0] || "there"}
          </h1>
          <p className="mt-2 text-slate-500">
            Keep your resume ready for the next opportunity.
          </p>
        </div>
        <Link to="/templates">
          <Button>
            <FaPlus />
            Create resume
          </Button>
        </Link>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Your resumes</p>
              <p className="mt-2 text-3xl font-black text-slate-900">{resumes.length}</p>
            </div>
            <span className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <FaFileAlt />
            </span>
          </div>
          <Link
            to="/my-resumes"
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            View all resumes <FaArrowRight className="text-xs" />
          </Link>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Profile readiness</p>
              <p className="mt-2 text-3xl font-black text-slate-900">{profileCompletion}%</p>
            </div>
            <span className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <FaUserCircle />
            </span>
          </div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${profileCompletion}%` }}
            />
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Templates available</p>
              <p className="mt-2 text-3xl font-black text-slate-900">{templateCount}</p>
            </div>
            <span className="rounded-xl bg-violet-50 p-3 text-violet-600">
              <FaPalette />
            </span>
          </div>
          <Link
            to="/templates"
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-violet-600 hover:text-violet-700"
          >
            Browse templates <FaArrowRight className="text-xs" />
          </Link>
        </Card>
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-bold text-slate-900">Recent resumes</h2>
              <p className="mt-1 text-sm text-slate-500">Pick up where you left off.</p>
            </div>
            <Link to="/my-resumes" className="text-sm font-semibold text-blue-600">
              View all
            </Link>
          </div>

          {recentResumes.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {recentResumes.map((resume) => {
                const template = resolveTemplate(resume.templateId, templates);
                return (
                  <Link
                    key={resume._id}
                    to={`/editor/${resume._id}`}
                    className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50"
                  >
                    <span className={`h-12 w-10 shrink-0 rounded-md ${template.styling.canvas}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-slate-900">
                        {resume.title || "Untitled Resume"}
                      </span>
                      <span className="mt-1 block text-xs text-slate-500">
                        {template.name} · {formatDate(resume.updatedAt)}
                      </span>
                    </span>
                    <FaArrowRight className="text-sm text-slate-300" />
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="px-5 py-12 text-center">
              <FaFileAlt className="mx-auto text-3xl text-slate-300" />
              <p className="mt-3 font-semibold text-slate-800">No resumes yet</p>
              <p className="mt-1 text-sm text-slate-500">
                Start with a template and create your first resume.
              </p>
              <Link to="/templates" className="mt-5 inline-block">
                <Button variant="secondary">
                  <FaPalette />
                  Browse templates
                </Button>
              </Link>
            </div>
          )}
        </Card>

        <Card className="flex flex-col justify-between bg-linear-to-br from-slate-900 to-blue-950 p-6 text-white">
          <div>
            <span className="inline-flex rounded-xl bg-white/10 p-3 text-blue-200">
              <FaBriefcase />
            </span>
            <h2 className="mt-5 text-xl font-bold">Career Assistant</h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              Soon you will be able to drop a CV, explore relevant jobs, and
              understand which skills to build next.
            </p>
          </div>
          <div className="mt-8 space-y-3">
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <FaCheckCircle className="text-emerald-400" />
              Job matching workspace
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <FaCheckCircle className="text-emerald-400" />
              Skill gap insights
            </div>
            <Button
              variant="secondary"
              className="mt-3 w-full border-white/20 bg-white/10 text-white hover:bg-white/20 focus:ring-white/20"
              onClick={() => navigate("/career-assistant")}
            >
              <FaSearch />
              Explore assistant
            </Button>
          </div>
        </Card>
      </section>

      <section className="mt-8 rounded-2xl border border-blue-100 bg-blue-50/70 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6">
        <div>
          <h2 className="font-bold text-slate-900">Make your next application stronger</h2>
          <p className="mt-1 text-sm text-slate-600">
            Choose a role-focused template and keep your resume ready to export.
          </p>
        </div>
        <Link to="/editor/new" className="mt-4 inline-block sm:mt-0">
          <Button variant="secondary">
            <FaEdit />
            Open editor
          </Button>
        </Link>
      </section>
    </main>
  );
};

export default Dashboard;
