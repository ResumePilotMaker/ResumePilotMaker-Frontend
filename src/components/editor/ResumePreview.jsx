import { memo } from "react";
import { parseSkills } from "../../utils/resume";
import { FONT_STACKS, resolveTemplateDesign } from "../../utils/templates";
import {
  BannerRightLayout,
  ClassicSerifLayout,
  DarkSidebarLeftLayout,
  EditorialSplitLayout,
  ExecutiveLayout,
  SidebarLeftLayout,
  SwissMinimalLayout,
  TechCompactLayout,
} from "./cvLayouts";

const hasText = (value) => Boolean(String(value || "").trim());
const rowHasContent = (row) => Object.values(row || {}).some(hasText);

const LAYOUT_COMPONENTS = {
  executive: ExecutiveLayout,
  "tech-compact": TechCompactLayout,
  "sidebar-left": SidebarLeftLayout,
  "editorial-split": EditorialSplitLayout,
  "classic-serif": ClassicSerifLayout,
  "swiss-minimal": SwissMinimalLayout,
};

// Built-in visual layout specializations so every template in the catalog has
// an unmistakable silhouette without altering backend layout token contracts.
const TEMPLATE_VISUAL_OVERRIDES = {
  "china-sales-007": { component: BannerRightLayout, variant: "banner-right" },
  "china-healthcare-009": {
    component: DarkSidebarLeftLayout,
    variant: "dark-sidebar-left",
  },
  "china-academic-006": { component: ClassicSerifLayout, variant: "scholarly" },
  "china-legal-010": { component: SwissMinimalLayout, variant: "chambers" },
};

/**
 * Multi-layout A4 Resume renderer (Precision SaaS — Option 1).
 *
 * Reads structured design tokens from `template.design` (`layout`, hex palette,
 * bundled font pairings, `skillStyle`, `density`, `sectionOrder`) so switching
 * templates genuinely transforms layout, typography, and section priority while
 * keeping the user's real resume content untouched.
 */
const ResumePreview = memo(function ResumePreview({ resume, template }) {
  const design = resolveTemplateDesign(template);
  const personal = resume?.personalInfo || {};

  const contactItems = [
    personal.email,
    personal.phone,
    personal.location,
    personal.website,
  ].filter(hasText);

  const data = {
    personal,
    contactItems,
    summary: resume?.summary || personal.about || "",
    skills: parseSkills(resume?.skills),
    experiences: (resume?.experiences || []).filter(rowHasContent),
    education: (resume?.education || []).filter(rowHasContent),
    projects: (resume?.projects || []).filter(rowHasContent),
    certifications: (resume?.certifications || []).filter(rowHasContent),
    languages: (resume?.languages || []).filter(rowHasContent),
    customSections: (resume?.customSections || []).filter(rowHasContent),
  };

  const override = template?.id ? TEMPLATE_VISUAL_OVERRIDES[template.id] : null;
  const LayoutComponent =
    override?.component || LAYOUT_COMPONENTS[design.layout] || ExecutiveLayout;
  const variant = override?.variant || design.layout;
  const bodyFontStack = FONT_STACKS[design.fontBody] || FONT_STACKS.Inter;

  return (
    <article
      data-cv-layout={design.layout}
      data-cv-variant={variant}
      className="cv-sheet mx-auto w-full max-w-[210mm] overflow-hidden rounded-lg border border-slate-200/90 bg-white shadow-md print:max-w-none print:rounded-none print:border-0 print:shadow-none"
      style={{ fontFamily: bodyFontStack }}
    >
      <LayoutComponent data={data} design={design} variant={variant} />
    </article>
  );
});

export default ResumePreview;
