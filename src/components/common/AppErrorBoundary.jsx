import { Component } from "react";

class AppErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Unhandled renderer error:", error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <section
          aria-labelledby="app-error-title"
          className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"
        >
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">
            ResumePilot
          </p>
          <h1 id="app-error-title" className="mt-3 text-2xl font-bold text-slate-900">
            Something went wrong
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            The app could not display this page. Reload to try again.
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-6 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-200"
          >
            Reload ResumePilot
          </button>
        </section>
      </main>
    );
  }
}

export default AppErrorBoundary;
