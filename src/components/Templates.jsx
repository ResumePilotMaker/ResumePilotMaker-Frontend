import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaEye, FaPalette, FaSearch, FaStar, FaTimes } from "react-icons/fa";
import { useResume } from "../contex/resumeContext";
import { TEMPLATES } from "../utils/templates";
import { Button, Card } from "./common/ui";

const TemplateMiniPreview = ({ template, large = false }) => (
  <div className={`relative overflow-hidden bg-slate-100 ${large ? "p-6" : "aspect-[1/1.35] p-4"}`}>
    <div
      className={`mx-auto h-full overflow-hidden rounded-lg shadow-md ${
        large ? "aspect-[1/1.35] max-w-sm" : "w-full"
      } ${template.styling?.canvas || "bg-white"}`}
    >
      <div className={`${template.styling?.header || ""} ${large ? "p-6" : "p-3!"}`}>
        <div className={`${template.styling?.name || ""} ${large ? "text-xl!" : "text-[9px]!"} truncate`}>
          Alex Morgan
        </div>
        <div className={`${template.styling?.role || ""} ${large ? "text-sm!" : "text-[6px]! mt-0.5!"} truncate`}>
          Product Designer
        </div>
      </div>
      <div className={large ? "space-y-4 p-5" : "p-3"}>
        {["Experience", "Education", "Skills"].map((section) => (
          <div key={section} className={large ? "" : "mb-2"}>
            <div className={`${template.styling?.heading || ""} ${large ? "text-xs!" : "text-[6px]! pb-0.5!"}`}>
              {section}
            </div>
            <div className="mt-1.5 space-y-1">
              <div className="h-0.5 w-full rounded bg-slate-200" />
              <div className="h-0.5 w-5/6 rounded bg-slate-200" />
              <div className="h-0.5 w-3/5 rounded bg-slate-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const Templates = () => {
  const navigate = useNavigate();
  const { templates, isAuthenticated, loading } = useResume();
  const [activeFilter, setActiveFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const templateList = useMemo(
    () => (templates.length ? templates : Object.values(TEMPLATES)).filter((t) => t.isActive !== false),
    [templates],
  );

  const categories = useMemo(
    () => ["All", ...new Set(templateList.map((template) => template.category).filter(Boolean))],
    [templateList],
  );

  const filteredTemplates = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return templateList
      .filter((template) => activeFilter === "All" || template.category === activeFilter)
      .filter((template) => {
        if (!term) return true;
        return [template.name, template.category, template.description, ...(template.tags || [])]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(term));
      })
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
  }, [activeFilter, searchTerm, templateList]);

  const handleSelectTemplate = (templateId) => {
    const target = `/editor/new?template=${encodeURIComponent(templateId)}`;
    if (isAuthenticated) navigate(target);
    else navigate("/login", { state: { from: target } });
  };

  if (loading && templates.length === 0) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="mt-4 text-slate-600">Loading templates...</p>
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <header className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">Resume designs</p>
        <h1 className="mt-2 flex items-center justify-center gap-3 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
          <FaPalette className="text-blue-600" />
          Choose your template
        </h1>
        <p className="mt-3 text-slate-500">
          Start with a role-focused layout, then make it yours in the editor.
        </p>
      </header>

      <section className="mx-auto mt-8 max-w-3xl" aria-label="Template filters">
        <div className="relative">
          <FaSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400" />
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search by role, style or skill..."
            aria-label="Search templates"
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pl-10 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              aria-label="Clear template search"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
            >
              <FaTimes />
            </button>
          )}
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {categories.map((category) => (
            <button
              type="button"
              key={category}
              onClick={() => setActiveFilter(category)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                activeFilter === category
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </section>

      <div className="mt-8 flex items-center justify-between text-sm text-slate-500">
        <span>{filteredTemplates.length} templates available</span>
        <span className="hidden sm:inline">Preview before you start</span>
      </div>

      {filteredTemplates.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-lg font-semibold text-slate-800">No templates found</p>
          <p className="mt-1 text-sm text-slate-500">Try another search or clear the filters.</p>
          <button
            type="button"
            onClick={() => {
              setActiveFilter("All");
              setSearchTerm("");
            }}
            className="mt-4 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredTemplates.map((template) => (
            <Card key={template.id} className="group relative overflow-hidden transition hover:-translate-y-1 hover:shadow-xl">
              {template.popularity > 0 && (
                <span className="absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-1 text-xs font-bold text-amber-950 shadow-sm">
                  <FaStar className="text-[10px]" /> Popular
                </span>
              )}
              <TemplateMiniPreview template={template} />
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-bold text-slate-900">{template.name}</h2>
                    <span className="mt-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {template.category || "General"}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">v{template.version || 1}</span>
                </div>
                <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">
                  {template.description || "A clean, professional layout for your next application."}
                </p>
                <div className="mt-4 flex gap-2">
                  <Button variant="secondary" className="flex-1 px-2 py-2 text-xs" onClick={() => setSelectedTemplate(template)}>
                    <FaEye /> Preview
                  </Button>
                  <Button className="flex-1 px-2 py-2 text-xs" onClick={() => handleSelectTemplate(template.id)}>
                    Use template
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {selectedTemplate && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => event.target === event.currentTarget && setSelectedTemplate(null)}
        >
          <section role="dialog" aria-modal="true" aria-labelledby="template-preview-title" className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <header className="flex items-start justify-between border-b border-slate-100 p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">Template preview</p>
                <h2 id="template-preview-title" className="mt-1 text-xl font-bold text-slate-900">{selectedTemplate.name}</h2>
                <p className="mt-1 text-sm text-slate-500">{selectedTemplate.category || "General"} · {selectedTemplate.layoutStyle || "Professional layout"}</p>
              </div>
              <button type="button" onClick={() => setSelectedTemplate(null)} aria-label="Close template preview" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <FaTimes />
              </button>
            </header>
            <div className="grid gap-6 p-5 md:grid-cols-[1fr_0.8fr]">
              <TemplateMiniPreview template={selectedTemplate} large />
              <div className="flex flex-col justify-between">
                <div>
                  <h3 className="font-semibold text-slate-900">About this template</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{selectedTemplate.description || "A professional layout designed to keep your experience clear and easy to scan."}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {(selectedTemplate.tags || []).map((tag) => (
                      <span key={tag} className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">#{tag}</span>
                    ))}
                  </div>
                </div>
                <Button className="mt-8 w-full" onClick={() => handleSelectTemplate(selectedTemplate.id)}>Use this template</Button>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
};

export default Templates;
