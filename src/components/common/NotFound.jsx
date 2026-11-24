import { Link } from "react-router-dom";
import { Home, Layers } from "lucide-react";

const NotFound = () => (
  <main className="flex min-h-[70vh] items-center justify-center px-4 py-12">
    <div className="text-center">
      <p className="font-display text-7xl font-bold tracking-tight text-brand-600 sm:text-8xl">
        404
      </p>
      <h1 className="font-display mt-4 text-2xl font-bold text-slate-900">
        Page not found
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
        The page you are looking for does not exist or may have been moved.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-brand-700"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          Go Home
        </Link>
        <Link
          to="/templates"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
        >
          <Layers className="h-4 w-4 text-slate-500" aria-hidden="true" />
          Browse Templates
        </Link>
      </div>
    </div>
  </main>
);

export default NotFound;
