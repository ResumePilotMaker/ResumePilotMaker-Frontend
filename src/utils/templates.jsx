// Template catalogue & structured design token resolver.
//
// Each template exposes both legacy `styling` (for backward compatibility) and
// structured `design` tokens (`layout`, hex colors, bundled font names,
// `skillStyle`, `density`, `sectionOrder`) so ResumePreview renders 6 genuinely
// distinct A4 layouts without relying on dynamic Tailwind JIT classes.

export const FONT_STACKS = Object.freeze({
  Inter: '"Inter Variable", Inter, ui-sans-serif, system-ui, -apple-system, sans-serif',
  "Plus Jakarta Sans":
    '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", "Inter Variable", ui-sans-serif, system-ui, sans-serif',
  "IBM Plex Sans": '"IBM Plex Sans", "Inter Variable", ui-sans-serif, system-ui, sans-serif',
  "DM Sans": '"DM Sans", "Inter Variable", ui-sans-serif, system-ui, sans-serif',
  "Source Serif 4":
    '"Source Serif 4 Variable", "Source Serif 4", Georgia, Cambria, "Times New Roman", serif',
  Merriweather: 'Merriweather, "Source Serif 4 Variable", Georgia, serif',
});

export const LAYOUT_LABELS = Object.freeze({
  executive: "Executive Masthead",
  "tech-compact": "Tech Compact",
  "sidebar-left": "Two-Column Sidebar",
  "editorial-split": "Editorial Split",
  "classic-serif": "Classic Serif",
  "swiss-minimal": "Swiss Rail",
});

export const TEMPLATE_SECTIONS = Object.freeze([
  "summary",
  "experiences",
  "education",
  "skills",
  "projects",
  "certifications",
  "languages",
  "customSections",
]);

export const DEFAULT_DESIGN = Object.freeze({
  layout: "executive",
  accent: "#2563EB",
  accentSecondary: "#1E40AF",
  surfaceTint: "#F8FAFC",
  headerBg: "#0F172A",
  headerText: "#FFFFFF",
  fontHeading: "Plus Jakarta Sans",
  fontBody: "Inter",
  skillStyle: "tags",
  density: "comfortable",
  sectionOrder: [...TEMPLATE_SECTIONS],
});

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

export const TEMPLATES = {
  "china-executive-001": {
    id: "china-executive-001",
    name: "Executive Obsidian",
    layoutStyle: "Executive • Masthead",
    category: "Executive",
    tags: ["executive", "leadership", "ats-friendly", "c-suite"],
    description:
      "Commanding executive layout with a deep obsidian masthead, gold accent rule, and balanced leadership hierarchy for directors, VPs, and C-suite leaders.",
    styling: {
      canvas: "bg-white shadow-2xl font-sans",
      header: "bg-slate-900 text-white p-8 border-b-4 border-amber-500",
      name: "text-3xl sm:text-4xl font-black tracking-tight text-white",
      role: "text-base sm:text-lg font-medium text-amber-300 mt-1.5 tracking-wide",
      heading:
        "text-xs font-extrabold uppercase tracking-widest text-slate-900 border-b-2 border-slate-900 pb-1.5",
      skillContainer: "flex flex-wrap gap-2 mt-3",
      skillBadge:
        "bg-slate-900 text-white px-3 py-1 rounded-md text-xs font-semibold tracking-wide",
    },
    design: {
      layout: "executive",
      accent: "#D97706",
      accentSecondary: "#0F172A",
      surfaceTint: "#F8FAFC",
      headerBg: "#0F172A",
      headerText: "#FFFFFF",
      fontHeading: "Plus Jakarta Sans",
      fontBody: "Inter",
      skillStyle: "tags",
      density: "comfortable",
      sectionOrder: [
        "summary",
        "experiences",
        "skills",
        "education",
        "projects",
        "certifications",
        "languages",
        "customSections",
      ],
    },
    previewImage: null,
    isActive: true,
    version: 3,
    popularity: 96,
  },
  "china-tech-002": {
    id: "china-tech-002",
    name: "Silicon Valley Tech",
    layoutStyle: "Compact • ATS Tech",
    category: "Tech",
    tags: ["software", "engineering", "data-science", "ats-safe"],
    description:
      "High-signal technical resume built for software engineers and architects, prioritizing skills and engineering projects in a dense ATS-friendly flow.",
    styling: {
      canvas: "bg-white shadow-xl font-sans",
      header:
        "bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white p-8",
      name: "text-3xl sm:text-4xl font-black tracking-tight text-white",
      role: "text-base sm:text-lg font-medium text-blue-100 mt-1.5",
      heading:
        "text-xs font-extrabold uppercase tracking-widest text-indigo-700 border-b-2 border-indigo-500/80 pb-1.5",
      skillContainer: "flex flex-wrap gap-2 mt-3",
      skillBadge:
        "bg-indigo-50 text-indigo-800 border border-indigo-200 px-3 py-1 rounded-lg text-xs font-semibold",
    },
    design: {
      layout: "tech-compact",
      accent: "#2563EB",
      accentSecondary: "#4F46E5",
      surfaceTint: "#EFF6FF",
      headerBg: "#FFFFFF",
      headerText: "#0F172A",
      fontHeading: "IBM Plex Sans",
      fontBody: "Inter",
      skillStyle: "tags",
      density: "compact",
      sectionOrder: [
        "summary",
        "skills",
        "experiences",
        "projects",
        "education",
        "certifications",
        "languages",
        "customSections",
      ],
    },
    previewImage: null,
    isActive: true,
    version: 3,
    popularity: 94,
  },
  "china-corporate-003": {
    id: "china-corporate-003",
    name: "Zurich Corporate",
    layoutStyle: "2-Column • Sidebar",
    category: "Corporate",
    tags: ["corporate", "management", "operations", "consulting"],
    description:
      "Structured two-column corporate resume pairing a crisp left profile sidebar with royal-navy accents for consulting, operations, and enterprise roles.",
    styling: {
      canvas: "bg-white shadow-lg font-sans",
      header: "bg-blue-900 text-white p-7 border-b-4 border-blue-500",
      name: "text-3xl font-bold tracking-tight text-white",
      role: "text-base font-medium text-blue-200 mt-1",
      heading:
        "text-xs font-bold uppercase tracking-wider text-blue-900 border-b-2 border-blue-700 pb-1.5",
      skillContainer: "flex flex-wrap gap-1.5 mt-2.5",
      skillBadge:
        "bg-blue-50 text-blue-800 border border-blue-200 px-2.5 py-1 rounded-md text-xs font-semibold",
    },
    design: {
      layout: "sidebar-left",
      accent: "#1E3A8A",
      accentSecondary: "#2563EB",
      surfaceTint: "#F1F5F9",
      headerBg: "#1E3A8A",
      headerText: "#FFFFFF",
      fontHeading: "Inter",
      fontBody: "Inter",
      skillStyle: "bordered",
      density: "comfortable",
      sectionOrder: [
        "summary",
        "experiences",
        "education",
        "projects",
        "skills",
        "certifications",
        "languages",
        "customSections",
      ],
    },
    previewImage: null,
    isActive: true,
    version: 3,
    popularity: 90,
  },
  "china-creative-004": {
    id: "china-creative-004",
    name: "Studio Editorial",
    layoutStyle: "Creative • Split Header",
    category: "Creative",
    tags: ["design", "product", "ui-ux", "brand"],
    description:
      "Modern editorial layout with an asymmetric split header, timeline accent rules, and generous breathing room for product designers and creative leads.",
    styling: {
      canvas: "bg-white shadow-2xl rounded-2xl overflow-hidden font-sans",
      header:
        "bg-gradient-to-r from-rose-600 via-pink-600 to-orange-500 text-white p-8",
      name: "text-4xl font-black tracking-tight text-white",
      role: "text-lg font-medium text-rose-100 mt-1.5",
      heading:
        "text-sm font-extrabold uppercase tracking-wider text-slate-900 border-l-4 border-rose-500 pl-3 py-0.5",
      skillContainer: "flex flex-wrap gap-2 mt-3",
      skillBadge:
        "bg-rose-50 text-rose-700 border border-rose-200 px-3 py-1 rounded-full text-xs font-semibold",
    },
    design: {
      layout: "editorial-split",
      accent: "#E11D48",
      accentSecondary: "#F97316",
      surfaceTint: "#FFF1F2",
      headerBg: "#FFFFFF",
      headerText: "#0F172A",
      fontHeading: "DM Sans",
      fontBody: "Inter",
      skillStyle: "pills",
      density: "spacious",
      sectionOrder: [
        "summary",
        "experiences",
        "projects",
        "skills",
        "education",
        "certifications",
        "languages",
        "customSections",
      ],
    },
    previewImage: null,
    isActive: true,
    version: 3,
    popularity: 87,
  },
  "china-finance-005": {
    id: "china-finance-005",
    name: "Wall Street Financial",
    layoutStyle: "Classic • Serif",
    category: "Corporate",
    tags: ["finance", "banking", "accounting", "investment"],
    description:
      "Traditional centered-masthead serif resume with refined emerald hairlines and inline skills tailored for banking, corporate finance, and auditing.",
    styling: {
      canvas: "bg-white shadow-xl font-serif",
      header: "bg-emerald-900 text-white p-7 border-b-4 border-emerald-500",
      name: "text-3xl font-serif font-bold tracking-tight text-white",
      role: "text-base font-sans font-medium text-emerald-200 mt-1",
      heading:
        "text-xs font-sans font-bold uppercase tracking-widest text-emerald-900 border-b-2 border-emerald-800 pb-1.5",
      skillContainer: "flex flex-wrap gap-2 mt-3 font-sans",
      skillBadge:
        "bg-emerald-50 text-emerald-900 border border-emerald-200 px-3 py-1 rounded-md text-xs font-semibold",
    },
    design: {
      layout: "classic-serif",
      accent: "#065F46",
      accentSecondary: "#047857",
      surfaceTint: "#ECFDF5",
      headerBg: "#FFFFFF",
      headerText: "#0F172A",
      fontHeading: "Source Serif 4",
      fontBody: "Inter",
      skillStyle: "inline",
      density: "compact",
      sectionOrder: [
        "summary",
        "experiences",
        "education",
        "certifications",
        "skills",
        "projects",
        "languages",
        "customSections",
      ],
    },
    previewImage: null,
    isActive: true,
    version: 3,
    popularity: 89,
  },
  "china-academic-006": {
    id: "china-academic-006",
    name: "Oxford Academic Resume",
    layoutStyle: "Classic • Scholarly",
    category: "Executive",
    tags: ["academic", "research", "faculty", "publications"],
    description:
      "Formal scholarly curriculum vitae putting Education and Research first, styled with classic serif typography and restrained crimson rules.",
    styling: {
      canvas: "bg-white shadow-lg font-serif",
      header: "bg-red-950 text-white p-7 border-b-4 border-red-700",
      name: "text-3xl font-serif font-bold tracking-wide text-white",
      role: "text-base font-sans font-medium text-red-200 mt-1",
      heading:
        "text-xs font-sans font-bold uppercase tracking-widest text-red-950 border-b-2 border-red-900 pb-1.5",
      skillContainer: "flex flex-wrap gap-1.5 mt-2.5 font-sans",
      skillBadge:
        "bg-red-50 text-red-950 border border-red-200 px-2.5 py-1 rounded text-xs font-medium",
    },
    design: {
      layout: "classic-serif",
      accent: "#991B1B",
      accentSecondary: "#7F1D1D",
      surfaceTint: "#FEF2F2",
      headerBg: "#FFFFFF",
      headerText: "#1E293B",
      fontHeading: "Merriweather",
      fontBody: "Source Serif 4",
      skillStyle: "inline",
      density: "comfortable",
      sectionOrder: [
        "summary",
        "education",
        "experiences",
        "projects",
        "customSections",
        "certifications",
        "skills",
        "languages",
      ],
    },
    previewImage: null,
    isActive: true,
    version: 3,
    popularity: 84,
  },
  "china-sales-007": {
    id: "china-sales-007",
    name: "Revenue & Growth",
    layoutStyle: "2-Column • High-Impact",
    category: "Corporate",
    tags: ["sales", "marketing", "growth", "business-development"],
    description:
      "Commercial two-column layout with warm terracotta sidebar accents built for account executives, growth marketers, and business development leads.",
    styling: {
      canvas: "bg-white shadow-xl font-sans",
      header:
        "bg-gradient-to-r from-amber-600 via-orange-600 to-red-600 text-white p-8",
      name: "text-3xl sm:text-4xl font-black tracking-tight text-white",
      role: "text-base sm:text-lg font-medium text-amber-100 mt-1.5",
      heading:
        "text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b-2 border-orange-500 pb-1.5",
      skillContainer: "flex flex-wrap gap-2 mt-3",
      skillBadge:
        "bg-orange-50 text-orange-800 border border-orange-200 px-3 py-1 rounded-lg text-xs font-semibold",
    },
    design: {
      layout: "sidebar-left",
      accent: "#C2410C",
      accentSecondary: "#EA580C",
      surfaceTint: "#FFF7ED",
      headerBg: "#9A3412",
      headerText: "#FFFFFF",
      fontHeading: "Plus Jakarta Sans",
      fontBody: "Inter",
      skillStyle: "bordered",
      density: "comfortable",
      sectionOrder: [
        "summary",
        "experiences",
        "projects",
        "education",
        "skills",
        "certifications",
        "languages",
        "customSections",
      ],
    },
    previewImage: null,
    isActive: true,
    version: 3,
    popularity: 85,
  },
  "china-minimal-008": {
    id: "china-minimal-008",
    name: "Nordic Minimalist",
    layoutStyle: "Swiss • Left Rail",
    category: "Tech",
    tags: ["minimal", "ats-friendly", "clean", "monochrome"],
    description:
      "Swiss two-rail monochrome architecture pairing left-aligned section labels with crisp whitespace and zero visual noise.",
    styling: {
      canvas: "bg-white shadow-lg font-sans",
      header: "bg-slate-50 border-b-2 border-slate-900 p-7 text-slate-900",
      name: "text-3xl sm:text-4xl font-black tracking-tight text-slate-900",
      role: "text-base font-semibold text-slate-600 mt-1",
      heading:
        "text-xs font-extrabold text-slate-900 uppercase tracking-widest border-b border-slate-300 pb-1.5",
      skillContainer: "flex flex-wrap gap-2 mt-2.5",
      skillBadge:
        "bg-white text-slate-800 border border-slate-300 px-2.5 py-1 rounded text-xs font-semibold",
    },
    design: {
      layout: "swiss-minimal",
      accent: "#0F172A",
      accentSecondary: "#475569",
      surfaceTint: "#F8FAFC",
      headerBg: "#FFFFFF",
      headerText: "#0F172A",
      fontHeading: "Inter",
      fontBody: "Inter",
      skillStyle: "inline",
      density: "spacious",
      sectionOrder: [
        "summary",
        "experiences",
        "projects",
        "skills",
        "education",
        "certifications",
        "languages",
        "customSections",
      ],
    },
    previewImage: null,
    isActive: true,
    version: 3,
    popularity: 92,
  },
  "china-healthcare-009": {
    id: "china-healthcare-009",
    name: "Clinical & Healthcare",
    layoutStyle: "2-Column • Clinical",
    category: "Executive",
    tags: ["healthcare", "medical", "clinical", "biotech"],
    description:
      "Calm clinical two-column layout with soft teal sidebar highlighting credentials, certifications, and clinical experience.",
    styling: {
      canvas: "bg-white shadow-xl font-sans",
      header: "bg-teal-800 text-white p-8 border-b-4 border-teal-400",
      name: "text-3xl sm:text-4xl font-bold tracking-tight text-white",
      role: "text-base sm:text-lg font-medium text-teal-100 mt-1.5",
      heading:
        "text-xs font-bold uppercase tracking-widest text-teal-900 border-b-2 border-teal-700 pb-1.5",
      skillContainer: "flex flex-wrap gap-2 mt-3",
      skillBadge:
        "bg-teal-50 text-teal-900 border border-teal-200 px-3 py-1 rounded-full text-xs font-semibold",
    },
    design: {
      layout: "sidebar-left",
      accent: "#0F766E",
      accentSecondary: "#0D9488",
      surfaceTint: "#F0FDFA",
      headerBg: "#115E59",
      headerText: "#FFFFFF",
      fontHeading: "IBM Plex Sans",
      fontBody: "Inter",
      skillStyle: "bordered",
      density: "comfortable",
      sectionOrder: [
        "summary",
        "experiences",
        "education",
        "certifications",
        "skills",
        "projects",
        "languages",
        "customSections",
      ],
    },
    previewImage: null,
    isActive: true,
    version: 3,
    popularity: 82,
  },
  "china-legal-010": {
    id: "china-legal-010",
    name: "Chambers Legal Counsel",
    layoutStyle: "Swiss • Legal Serif",
    category: "Executive",
    tags: ["legal", "counsel", "compliance", "policy"],
    description:
      "Authoritative legal layout pairing serif headings with a clean left-rail structure designed for corporate counsel, compliance, and policy advisors.",
    styling: {
      canvas: "bg-white shadow-2xl font-serif",
      header: "bg-slate-950 text-white p-7 border-b-4 border-blue-800",
      name: "text-3xl font-serif font-bold tracking-wide text-white",
      role: "text-base font-sans font-medium text-slate-300 mt-1",
      heading:
        "text-xs font-sans font-bold uppercase tracking-widest text-slate-900 border-b-2 border-slate-800 pb-1.5",
      skillContainer: "flex flex-wrap gap-1.5 mt-2.5 font-sans",
      skillBadge:
        "bg-slate-100 text-slate-900 border border-slate-300 px-2.5 py-1 rounded text-xs font-semibold",
    },
    design: {
      layout: "swiss-minimal",
      accent: "#1E293B",
      accentSecondary: "#1D4ED8",
      surfaceTint: "#F8FAFC",
      headerBg: "#FFFFFF",
      headerText: "#0F172A",
      fontHeading: "Source Serif 4",
      fontBody: "Inter",
      skillStyle: "inline",
      density: "comfortable",
      sectionOrder: [
        "summary",
        "experiences",
        "education",
        "certifications",
        "skills",
        "customSections",
        "projects",
        "languages",
      ],
    },
    previewImage: null,
    isActive: true,
    version: 3,
    popularity: 80,
  },
};

// Used whenever the requested template is missing or unknown.
export const DEFAULT_TEMPLATE_ID = "china-executive-001";

const FALLBACK_STYLING = {
  canvas: "bg-white shadow-lg font-sans",
  header: "bg-slate-900 text-white p-8",
  name: "text-4xl font-bold",
  role: "text-lg font-light text-slate-300 mt-1",
  heading: "text-lg font-semibold text-slate-800 border-b-2 border-slate-900 pb-2",
  skillContainer: "flex flex-wrap gap-2 mt-3",
  skillBadge: "bg-slate-200 text-slate-800 px-3 py-1 rounded-full text-sm",
};

/** Resolves a complete, safe `design` token object for any template. */
export const resolveTemplateDesign = (template) => {
  const bundled = template?.id ? TEMPLATES[template.id]?.design : null;
  const raw = template?.design && typeof template.design === "object" ? template.design : {};
  const merged = { ...DEFAULT_DESIGN, ...(bundled || {}), ...raw };

  const order = Array.isArray(merged.sectionOrder)
    ? [
        ...new Set(merged.sectionOrder.filter((s) => TEMPLATE_SECTIONS.includes(s))),
        ...TEMPLATE_SECTIONS.filter((s) => !merged.sectionOrder.includes(s)),
      ]
    : [...DEFAULT_DESIGN.sectionOrder];

  return {
    layout: merged.layout || DEFAULT_DESIGN.layout,
    accent: HEX_COLOR.test(String(merged.accent || "")) ? merged.accent : DEFAULT_DESIGN.accent,
    accentSecondary: HEX_COLOR.test(String(merged.accentSecondary || ""))
      ? merged.accentSecondary
      : DEFAULT_DESIGN.accentSecondary,
    surfaceTint: HEX_COLOR.test(String(merged.surfaceTint || ""))
      ? merged.surfaceTint
      : DEFAULT_DESIGN.surfaceTint,
    headerBg: HEX_COLOR.test(String(merged.headerBg || ""))
      ? merged.headerBg
      : DEFAULT_DESIGN.headerBg,
    headerText: HEX_COLOR.test(String(merged.headerText || ""))
      ? merged.headerText
      : DEFAULT_DESIGN.headerText,
    fontHeading: FONT_STACKS[merged.fontHeading] ? merged.fontHeading : DEFAULT_DESIGN.fontHeading,
    fontBody: FONT_STACKS[merged.fontBody] ? merged.fontBody : DEFAULT_DESIGN.fontBody,
    skillStyle: merged.skillStyle || DEFAULT_DESIGN.skillStyle,
    density: merged.density || DEFAULT_DESIGN.density,
    sectionOrder: order,
  };
};

/**
 * Strips legacy "China " prefixes from template names/descriptions and merges
 * upgraded bundled styling/design tokens when a DB row predates v3.
 */
export const normalizeTemplateMeta = (template) => {
  if (!template) return template;
  const bundled = TEMPLATES[template.id];
  const hasLegacyPrefix = /^china\s+/i.test(String(template.name || ""));
  const name =
    hasLegacyPrefix && bundled
      ? bundled.name
      : String(template.name || "").replace(/^China\s+/i, "");
  const description =
    hasLegacyPrefix && bundled
      ? bundled.description
      : String(template.description || "")
          .replace(/\b(?:in\s+)?China(?:'s)?\b/gi, "")
          .replace(/\bChinese\s+/gi, "")
          .trim();
  const layoutStyle =
    bundled && (!template.layoutStyle || /^[a-z]+$/.test(template.layoutStyle))
      ? bundled.layoutStyle
      : template.layoutStyle;
  const styling =
    bundled && Number(template.version || 1) <= 1
      ? { ...FALLBACK_STYLING, ...bundled.styling }
      : { ...FALLBACK_STYLING, ...(bundled?.styling || {}), ...(template.styling || {}) };
  const design = resolveTemplateDesign({
    ...template,
    design:
      template.design && Object.keys(template.design).length > 0
        ? template.design
        : bundled?.design,
  });

  return {
    ...template,
    name,
    description,
    layoutStyle,
    styling,
    design,
  };
};

/** Clean display code without legacy `china-` prefix for UI badges. */
export const formatTemplateSlug = (slug) =>
  String(slug || "").replace(/^china-/i, "");

/**
 * Resolve a template id to a template object.
 * `apiTemplates` wins over bundled entries so server-side/admin edits apply
 * immediately without a redeploy.
 */
export const resolveTemplate = (templateId, apiTemplates = []) => {
  const fromApi = Array.isArray(apiTemplates)
    ? apiTemplates.find((t) => t?.id === templateId)
    : null;

  const template = normalizeTemplateMeta(
    fromApi || TEMPLATES[templateId] || TEMPLATES[DEFAULT_TEMPLATE_ID],
  );

  return {
    ...template,
    styling: { ...FALLBACK_STYLING, ...(template?.styling || {}) },
    design: resolveTemplateDesign(template),
  };
};

/** True when the id maps to a real template. Used to warn on bad URLs. */
export const isKnownTemplate = (templateId, apiTemplates = []) => {
  if (!templateId) return false;
  if (TEMPLATES[templateId]) return true;
  return Array.isArray(apiTemplates)
    ? apiTemplates.some((t) => t?.id === templateId)
    : false;
};
