import { FONT_STACKS } from "../../utils/templates";
import Markdown from "./Markdown";

const hasText = (value) => Boolean(String(value || "").trim());

const DENSITY = {
  compact: {
    pagePad: "p-6 sm:p-7",
    sectionGap: "space-y-4",
    entryGap: "space-y-2.5",
    bodyText: "text-[13px] leading-[1.5]",
    itemTitle: "text-[13.5px]",
  },
  comfortable: {
    pagePad: "p-7 sm:p-8",
    sectionGap: "space-y-5",
    entryGap: "space-y-3.5",
    bodyText: "text-[13.5px] leading-[1.58]",
    itemTitle: "text-sm",
  },
  spacious: {
    pagePad: "p-8 sm:p-9",
    sectionGap: "space-y-6",
    entryGap: "space-y-4",
    bodyText: "text-[14px] leading-[1.65]",
    itemTitle: "text-sm",
  },
};

const getDensity = (density) => DENSITY[density] || DENSITY.comfortable;

const DateChip = ({ value }) =>
  hasText(value) ? (
    <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 text-[11.5px] font-medium tabular-nums text-slate-600">
      {value}
    </span>
  ) : null;

/** Precision SaaS hairline heading with accent typography & subtle divider. */
const SectionHeading = ({ title, design, variant = "hairline" }) => {
  const headingStyle = {
    fontFamily: FONT_STACKS[design.fontHeading] || FONT_STACKS.Inter,
  };

  if (variant === "editorial") {
    return (
      <h2
        className="cv-section-heading mb-3 pl-3 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-900"
        style={{ ...headingStyle, borderLeft: `3px solid ${design.accent}` }}
      >
        {title}
      </h2>
    );
  }

  if (variant === "serif") {
    return (
      <h2
        className="cv-section-heading mb-3 pb-1 text-[11.5px] font-bold uppercase tracking-[0.14em]"
        style={{
          ...headingStyle,
          color: design.accent,
          borderBottom: `1.5px solid ${design.accent}45`,
        }}
      >
        {title}
      </h2>
    );
  }

  if (variant === "sidebar") {
    return (
      <h2
        className="cv-section-heading mb-2 text-[10.5px] font-bold uppercase tracking-[0.14em]"
        style={{ ...headingStyle, color: design.accent }}
      >
        {title}
      </h2>
    );
  }

  return (
    <h2
      className="cv-section-heading mb-3 pb-1.5 text-[11px] font-bold uppercase tracking-[0.13em]"
      style={{
        ...headingStyle,
        color: design.accent,
        borderBottom: `1.5px solid ${design.accent}35`,
      }}
    >
      {title}
    </h2>
  );
};

const SkillList = ({ skills, design, compact = false }) => {
  if (!skills.length) return null;

  if (design.skillStyle === "inline") {
    return (
      <p className="text-[13px] leading-relaxed text-slate-700">
        {skills.join("  ·  ")}
      </p>
    );
  }

  if (design.skillStyle === "bordered") {
    return (
      <div className={`flex flex-wrap ${compact ? "gap-1.5" : "gap-2"}`}>
        {skills.map((skill) => (
          <span
            key={skill}
            className="rounded-md border bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700"
            style={{ borderColor: `${design.accent}45` }}
          >
            {skill}
          </span>
        ))}
      </div>
    );
  }

  if (design.skillStyle === "pills") {
    return (
      <div className={`flex flex-wrap ${compact ? "gap-1.5" : "gap-2"}`}>
        {skills.map((skill) => (
          <span
            key={skill}
            className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
            style={{
              backgroundColor: `${design.accent}14`,
              color: design.accent,
            }}
          >
            {skill}
          </span>
        ))}
      </div>
    );
  }

  // Default: Precision SaaS soft-tinted tags
  return (
    <div className={`flex flex-wrap ${compact ? "gap-1.5" : "gap-2"}`}>
      {skills.map((skill) => (
        <span
          key={skill}
          className="rounded-md px-2.5 py-0.5 text-xs font-semibold"
          style={{
            backgroundColor: `${design.accent}12`,
            color: design.accent,
          }}
        >
          {skill}
        </span>
      ))}
    </div>
  );
};

/** Renders the body content of any named section cleanly. */
const SectionContent = ({ sectionKey, data, design, density }) => {
  const { summary, experiences, education, skills, projects, certifications, languages, customSections } = data;

  switch (sectionKey) {
    case "summary":
      if (!hasText(summary)) return null;
      return <Markdown className={`${density.bodyText} text-slate-700`}>{summary}</Markdown>;

    case "experiences":
      if (!experiences.length) return null;
      return (
        <div className={density.entryGap}>
          {experiences.map((item, idx) => (
            <div key={idx} className="cv-entry space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className={`${density.itemTitle} font-bold text-slate-900`}>
                  {item.role}
                  {hasText(item.role) && hasText(item.company) && (
                    <span className="font-normal text-slate-400"> · </span>
                  )}
                  {hasText(item.company) && (
                    <span className="font-semibold text-slate-700">{item.company}</span>
                  )}
                </h3>
                <DateChip value={item.duration} />
              </div>
              {hasText(item.summary) && (
                <Markdown className={`${density.bodyText} text-slate-600`}>
                  {item.summary}
                </Markdown>
              )}
            </div>
          ))}
        </div>
      );

    case "education":
      if (!education.length) return null;
      return (
        <div className={density.entryGap}>
          {education.map((item, idx) => (
            <div key={idx} className="cv-entry flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className={`${density.itemTitle} font-bold text-slate-900`}>{item.school}</h3>
                {hasText(item.degree) && (
                  <p className={`${density.bodyText} font-medium text-slate-600`}>{item.degree}</p>
                )}
              </div>
              <DateChip value={item.duration} />
            </div>
          ))}
        </div>
      );

    case "skills":
      return <SkillList skills={skills} design={design} />;

    case "projects":
      if (!projects.length) return null;
      return (
        <div className={density.entryGap}>
          {projects.map((item, idx) => (
            <div key={idx} className="cv-entry space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className={`${density.itemTitle} font-bold text-slate-900`}>{item.title}</h3>
                {hasText(item.tech) && (
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                    {item.tech}
                  </span>
                )}
              </div>
              {hasText(item.details) && (
                <Markdown className={`${density.bodyText} text-slate-600`}>
                  {item.details}
                </Markdown>
              )}
            </div>
          ))}
        </div>
      );

    case "certifications":
      if (!certifications.length) return null;
      return (
        <div className="space-y-2">
          {certifications.map((item, idx) => (
            <div key={idx} className="cv-entry flex flex-wrap items-baseline justify-between gap-2">
              <h3 className={`${density.itemTitle} font-semibold text-slate-900`}>
                {item.name}
                {hasText(item.issuer) && (
                  <span className="font-normal text-slate-600"> — {item.issuer}</span>
                )}
              </h3>
              {hasText(item.year) && (
                <span className="text-xs font-medium tabular-nums text-slate-500">{item.year}</span>
              )}
            </div>
          ))}
        </div>
      );

    case "languages":
      if (!languages.length) return null;
      return (
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-slate-700">
          {languages.map((item, idx) => (
            <span key={idx} className="inline-flex items-baseline gap-1.5">
              <strong className="font-semibold text-slate-900">{item.name}</strong>
              {hasText(item.level) && <span className="text-xs text-slate-500">({item.level})</span>}
            </span>
          ))}
        </div>
      );

    case "customSections":
      if (!customSections.length) return null;
      return null; // Rendered individually so each custom block has its own heading

    default:
      return null;
  }
};

const SECTION_LABELS = {
  summary: "Professional Summary",
  experiences: "Work Experience",
  education: "Education",
  skills: "Core Skills",
  projects: "Key Projects",
  certifications: "Certifications",
  languages: "Languages",
};

const sectionHasContent = (key, data) => {
  if (key === "summary") return hasText(data.summary);
  if (key === "skills") return data.skills.length > 0;
  return Array.isArray(data[key]) && data[key].length > 0;
};

/** Renders ordered sections in a standard vertical flow. */
const OrderedSections = ({
  keys,
  data,
  design,
  density,
  headingVariant = "hairline",
  labelOverrides = {},
}) => (
  <div className={density.sectionGap}>
    {keys.map((key) => {
      if (!sectionHasContent(key, data)) return null;

      if (key === "customSections") {
        return data.customSections.map((item, idx) => (
          <section key={`custom-${idx}`} className="cv-entry">
            <SectionHeading
              title={item.title || "Additional Information"}
              design={design}
              variant={headingVariant}
            />
            {hasText(item.details) && (
              <Markdown className={`${density.bodyText} text-slate-600`}>
                {item.details}
              </Markdown>
            )}
          </section>
        ));
      }

      return (
        <section key={key}>
          <SectionHeading
            title={labelOverrides[key] || SECTION_LABELS[key]}
            design={design}
            variant={headingVariant}
          />
          <SectionContent sectionKey={key} data={data} design={design} density={density} />
        </section>
      );
    })}
  </div>
);

/* ==========================================================================
   1. EXECUTIVE MASTHEAD (`executive`)
   Dark executive masthead with thin accent bar + balanced single-column flow
   ========================================================================== */
export const ExecutiveLayout = ({ data, design }) => {
  const density = getDensity(design.density);
  const { personal, contactItems } = data;
  const headingFont = { fontFamily: FONT_STACKS[design.fontHeading] };

  return (
    <>
      <header
        className="px-7 py-6 sm:px-8 sm:py-7"
        style={{
          backgroundColor: design.headerBg,
          color: design.headerText,
          borderBottom: `3px solid ${design.accent}`,
        }}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl" style={headingFont}>
              {personal.fullname || "Your Name"}
            </h1>
            <p className="mt-1 text-sm font-semibold tracking-wide" style={{ color: design.accent }}>
              {personal.role || "Professional Title"}
            </p>
          </div>
          {contactItems.length > 0 && (
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs opacity-85 sm:max-w-xs sm:justify-end sm:text-right">
              {contactItems.map((item, i) => (
                <span key={i}>{item}</span>
              ))}
            </div>
          )}
        </div>
      </header>

      <div className={`${density.pagePad} text-slate-700`}>
        <OrderedSections
          keys={design.sectionOrder}
          data={data}
          design={design}
          density={density}
          labelOverrides={{ summary: "Executive Profile", skills: "Core Competencies" }}
        />
      </div>
    </>
  );
};

/* ==========================================================================
   2. TECH COMPACT (`tech-compact`)
   Clean white top bar with crisp accent stripe, monospace contact metadata,
   compact ATS density, and Skills/Projects prioritized cleanly.
   ========================================================================== */
export const TechCompactLayout = ({ data, design }) => {
  const density = getDensity(design.density);
  const { personal, contactItems } = data;
  const headingFont = { fontFamily: FONT_STACKS[design.fontHeading] };

  return (
    <div style={{ borderTop: `4px solid ${design.accent}` }}>
      <header className="border-b border-slate-200 px-6 pb-4 pt-6 sm:px-7">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.75rem]" style={headingFont}>
              {personal.fullname || "Your Name"}
            </h1>
            <p className="mt-0.5 text-sm font-semibold" style={{ color: design.accent }}>
              {personal.role || "Software Engineer"}
            </p>
          </div>
          {contactItems.length > 0 && (
            <p className="font-mono text-[11px] leading-relaxed text-slate-500 sm:max-w-sm sm:text-right">
              {contactItems.join("  ·  ")}
            </p>
          )}
        </div>
      </header>

      <div className={`${density.pagePad} text-slate-700`}>
        <OrderedSections
          keys={design.sectionOrder}
          data={data}
          design={design}
          density={density}
          labelOverrides={{
            skills: "Technical Stack",
            experiences: "Engineering Experience",
            projects: "Key Systems & Projects",
          }}
        />
      </div>
    </div>
  );
};

/* ==========================================================================
   3. TWO-COLUMN SIDEBAR (`sidebar-left`)
   Genuine 34% tinted left column (Identity, Contact, Skills, Languages,
   Certifications) + 66% white main column (Summary, Experience, Projects, Education).
   ========================================================================== */
export const SidebarLeftLayout = ({ data, design }) => {
  const density = getDensity(design.density);
  const { personal, contactItems, skills, languages, certifications } = data;
  const headingFont = { fontFamily: FONT_STACKS[design.fontHeading] };

  const sidebarKeys = new Set(["skills", "languages", "certifications"]);
  const mainKeys = design.sectionOrder.filter((key) => !sidebarKeys.has(key));

  return (
    <div className="grid min-h-[260mm] grid-cols-1 sm:grid-cols-[34%_66%] print:grid-cols-[34%_66%]">
      {/* Left Tinted Sidebar */}
      <aside
        className="space-y-5 border-b border-slate-200 p-6 sm:border-b-0 sm:border-r print:border-b-0 print:border-r"
        style={{
          backgroundColor: design.surfaceTint,
          borderTop: `4px solid ${design.accent}`,
        }}
      >
        <div>
          <h1
            className="text-xl font-bold leading-tight tracking-tight text-slate-900 sm:text-2xl"
            style={headingFont}
          >
            {personal.fullname || "Your Name"}
          </h1>
          <p className="mt-1 text-xs font-semibold tracking-wide" style={{ color: design.accent }}>
            {personal.role || "Professional Title"}
          </p>
        </div>

        {contactItems.length > 0 && (
          <section className="border-t border-slate-200/80 pt-4">
            <SectionHeading title="Contact" design={design} variant="sidebar" />
            <ul className="space-y-1.5 text-xs text-slate-600 break-words">
              {contactItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>
        )}

        {skills.length > 0 && (
          <section className="border-t border-slate-200/80 pt-4">
            <SectionHeading title="Core Skills" design={design} variant="sidebar" />
            <SkillList skills={skills} design={design} compact />
          </section>
        )}

        {certifications.length > 0 && (
          <section className="border-t border-slate-200/80 pt-4">
            <SectionHeading title="Certifications" design={design} variant="sidebar" />
            <div className="space-y-2.5">
              {certifications.map((item, idx) => (
                <div key={idx} className="cv-entry text-xs">
                  <p className="font-semibold text-slate-900">{item.name}</p>
                  {(hasText(item.issuer) || hasText(item.year)) && (
                    <p className="text-[11px] text-slate-500">
                      {[item.issuer, item.year].filter(hasText).join(" · ")}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {languages.length > 0 && (
          <section className="border-t border-slate-200/80 pt-4">
            <SectionHeading title="Languages" design={design} variant="sidebar" />
            <ul className="space-y-1.5 text-xs text-slate-700">
              {languages.map((item, idx) => (
                <li key={idx} className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-900">{item.name}</span>
                  {hasText(item.level) && (
                    <span className="text-[11px] text-slate-500">{item.level}</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>

      {/* Main White Column */}
      <div
        className="bg-white p-6 text-slate-700 sm:p-7"
        style={{ borderTop: `4px solid ${design.accent}` }}
      >
        <OrderedSections
          keys={mainKeys}
          data={data}
          design={design}
          density={density}
        />
      </div>
    </div>
  );
};

/* ==========================================================================
   3B. DARK SIDEBAR LEFT (`dark-sidebar-left`, e.g. Clinical & Healthcare)
   Deep colored left credential column with crisp white typography + clean
   white right main stream for clinical/medical/credential-heavy roles.
   ========================================================================== */
export const DarkSidebarLeftLayout = ({ data, design }) => {
  const density = getDensity(design.density);
  const { personal, contactItems, skills, languages, certifications } = data;
  const headingFont = { fontFamily: FONT_STACKS[design.fontHeading] };

  const sidebarKeys = new Set(["skills", "languages", "certifications"]);
  const mainKeys = design.sectionOrder.filter((key) => !sidebarKeys.has(key));

  return (
    <div className="grid min-h-[260mm] grid-cols-1 sm:grid-cols-[34%_66%] print:grid-cols-[34%_66%]">
      <aside
        className="space-y-5 p-6 text-white"
        style={{ backgroundColor: design.headerBg }}
      >
        <div className="border-b border-white/15 pb-4">
          <h1
            className="text-xl font-bold leading-tight tracking-tight text-white sm:text-2xl"
            style={headingFont}
          >
            {personal.fullname || "Your Name"}
          </h1>
          <p className="mt-1 text-xs font-medium text-white/80">
            {personal.role || "Professional Title"}
          </p>
        </div>

        {contactItems.length > 0 && (
          <section className="space-y-1.5">
            <h2
              className="cv-section-heading text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/70"
              style={headingFont}
            >
              Contact
            </h2>
            <ul className="space-y-1 text-xs text-white/90 break-words">
              {contactItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>
        )}

        {certifications.length > 0 && (
          <section className="space-y-2 border-t border-white/15 pt-4">
            <h2
              className="cv-section-heading text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/70"
              style={headingFont}
            >
              Credentials &amp; Licenses
            </h2>
            <div className="space-y-2">
              {certifications.map((item, idx) => (
                <div key={idx} className="cv-entry text-xs">
                  <p className="font-semibold text-white">{item.name}</p>
                  {(hasText(item.issuer) || hasText(item.year)) && (
                    <p className="text-[11px] text-white/70">
                      {[item.issuer, item.year].filter(hasText).join(" · ")}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {skills.length > 0 && (
          <section className="space-y-2 border-t border-white/15 pt-4">
            <h2
              className="cv-section-heading text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/70"
              style={headingFont}
            >
              Core Specialties
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((skill, idx) => (
                <span
                  key={`${skill}-${idx}`}
                  className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white"
                >
                  {skill}
                </span>
              ))}
            </div>
          </section>
        )}

        {languages.length > 0 && (
          <section className="space-y-1.5 border-t border-white/15 pt-4">
            <h2
              className="cv-section-heading text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/70"
              style={headingFont}
            >
              Languages
            </h2>
            <ul className="space-y-1 text-xs text-white/90">
              {languages.map((item, idx) => (
                <li key={idx} className="flex items-center justify-between gap-2">
                  <span className="font-medium">{item.name}</span>
                  {hasText(item.level) && (
                    <span className="text-[11px] text-white/70">{item.level}</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>

      <div className="bg-white p-6 text-slate-700 sm:p-7">
        <OrderedSections
          keys={mainKeys}
          data={data}
          design={design}
          density={density}
        />
      </div>
    </div>
  );
};

/* ==========================================================================
   3C. BANNER + RIGHT SIDEBAR (`banner-right`, e.g. Revenue & Growth)
   Full-width colored top banner paired with 65% main experience column on the
   left and a warm 35% tinted highlights rail on the right.
   ========================================================================== */
export const BannerRightLayout = ({ data, design }) => {
  const density = getDensity(design.density);
  const { personal, contactItems, skills, languages, certifications, education } = data;
  const headingFont = { fontFamily: FONT_STACKS[design.fontHeading] };

  const rightRailKeys = new Set(["skills", "languages", "certifications", "education"]);
  const mainKeys = design.sectionOrder.filter((key) => !rightRailKeys.has(key));

  return (
    <div className="flex min-h-[260mm] flex-col">
      <header
        className="px-7 py-6 text-white sm:px-8"
        style={{
          backgroundColor: design.headerBg,
          borderBottom: `4px solid ${design.accent}`,
        }}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl" style={headingFont}>
              {personal.fullname || "Your Name"}
            </h1>
            <p className="mt-1 text-sm font-medium text-white/85">
              {personal.role || "Professional Title"}
            </p>
          </div>
          {contactItems.length > 0 && (
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-white/80 sm:max-w-xs sm:justify-end sm:text-right">
              {contactItems.map((item, i) => (
                <span key={i}>{item}</span>
              ))}
            </div>
          )}
        </div>
      </header>

      <div className="grid flex-1 grid-cols-1 sm:grid-cols-[65%_35%] print:grid-cols-[65%_35%]">
        <div className="bg-white p-6 text-slate-700 sm:p-7">
          <OrderedSections
            keys={mainKeys}
            data={data}
            design={design}
            density={density}
          />
        </div>

        <aside
          className="space-y-5 border-t border-slate-200 p-6 sm:border-l sm:border-t-0 print:border-l print:border-t-0"
          style={{ backgroundColor: design.surfaceTint }}
        >
          {skills.length > 0 && (
            <section>
              <SectionHeading title="Core Strengths" design={design} variant="sidebar" />
              <SkillList skills={skills} design={design} compact />
            </section>
          )}

          {education.length > 0 && (
            <section className="border-t border-slate-200/80 pt-4">
              <SectionHeading title="Education" design={design} variant="sidebar" />
              <div className="space-y-2.5">
                {education.map((item, idx) => (
                  <div key={idx} className="cv-entry text-xs">
                    <p className="font-semibold text-slate-900">{item.school}</p>
                    {hasText(item.degree) && (
                      <p className="text-[11px] text-slate-600">{item.degree}</p>
                    )}
                    {hasText(item.duration) && (
                      <p className="mt-0.5 text-[10.5px] text-slate-400">{item.duration}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {certifications.length > 0 && (
            <section className="border-t border-slate-200/80 pt-4">
              <SectionHeading title="Certifications" design={design} variant="sidebar" />
              <div className="space-y-2">
                {certifications.map((item, idx) => (
                  <div key={idx} className="cv-entry text-xs">
                    <p className="font-semibold text-slate-900">{item.name}</p>
                    {(hasText(item.issuer) || hasText(item.year)) && (
                      <p className="text-[11px] text-slate-500">
                        {[item.issuer, item.year].filter(hasText).join(" · ")}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {languages.length > 0 && (
            <section className="border-t border-slate-200/80 pt-4">
              <SectionHeading title="Languages" design={design} variant="sidebar" />
              <ul className="space-y-1.5 text-xs text-slate-700">
                {languages.map((item, idx) => (
                  <li key={idx} className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-900">{item.name}</span>
                    {hasText(item.level) && (
                      <span className="text-[11px] text-slate-500">{item.level}</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
};

/* ==========================================================================
   4. EDITORIAL SPLIT HEADER (`editorial-split`)
   Asymmetric 2-column header (display name left, accent-bordered contact right),
   soft-tinted summary callout, left-accent editorial headings.
   ========================================================================== */
export const EditorialSplitLayout = ({ data, design }) => {
  const density = getDensity(design.density);
  const { personal, contactItems, summary } = data;
  const headingFont = { fontFamily: FONT_STACKS[design.fontHeading] };
  const remainingKeys = design.sectionOrder.filter((k) => k !== "summary");

  return (
    <div style={{ borderTop: `5px solid ${design.accent}` }}>
      <header className="grid gap-4 border-b border-slate-200 px-7 py-6 sm:grid-cols-[1.35fr_0.65fr] sm:items-center sm:px-8 print:grid-cols-[1.35fr_0.65fr]">
        <div>
          <p
            className="text-[11px] font-bold uppercase tracking-[0.18em]"
            style={{ color: design.accent }}
          >
            {personal.role || "Product & Creative Lead"}
          </p>
          <h1
            className="mt-1.5 text-3xl font-extrabold leading-none tracking-tight text-slate-900 sm:text-4xl"
            style={headingFont}
          >
            {personal.fullname || "Your Name"}
          </h1>
        </div>

        {contactItems.length > 0 && (
          <div
            className="space-y-1 text-xs text-slate-600 sm:border-l sm:pl-4 sm:text-right print:border-l print:pl-4 print:text-right"
            style={{ borderColor: `${design.accent}40` }}
          >
            {contactItems.map((item, idx) => (
              <p key={idx} className="break-words">
                {item}
              </p>
            ))}
          </div>
        )}
      </header>

      <div className={`${density.pagePad} ${density.sectionGap} text-slate-700`}>
        {hasText(summary) && (
          <div
            className="rounded-lg p-4"
            style={{
              backgroundColor: design.surfaceTint,
              borderLeft: `3px solid ${design.accent}`,
            }}
          >
            <Markdown className={`${density.bodyText} text-slate-700`}>{summary}</Markdown>
          </div>
        )}

        <OrderedSections
          keys={remainingKeys}
          data={data}
          design={design}
          density={density}
          headingVariant="editorial"
          labelOverrides={{
            experiences: "Selected Experience",
            projects: "Featured Projects",
            skills: "Skills & Craft",
          }}
        />
      </div>
    </div>
  );
};

/* ==========================================================================
   5. CLASSIC SERIF (`classic-serif`)
   Traditional centered serif masthead, restrained color rules, inline skills.
   Honors sectionOrder (Academic puts Education & Research first!).
   ========================================================================== */
export const ClassicSerifLayout = ({ data, design, variant = "" }) => {
  const density = getDensity(design.density);
  const { personal, contactItems } = data;
  const headingFont = { fontFamily: FONT_STACKS[design.fontHeading] };
  const isAcademic = variant === "scholarly";

  return (
    <div style={{ borderTop: `${isAcademic ? "5px double" : "3px solid"} ${design.accent}` }}>
      <header
        className={`mx-7 border-b pb-4 pt-7 sm:mx-8 ${isAcademic ? "text-left" : "text-center"}`}
        style={{ borderColor: `${design.accent}45` }}
      >
        <div className={isAcademic ? "flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between" : ""}>
          <div>
            <h1
              className={`font-bold text-slate-900 ${
                isAcademic
                  ? "text-2xl tracking-tight sm:text-3xl"
                  : "text-2xl uppercase tracking-[0.06em] sm:text-3xl"
              }`}
              style={headingFont}
            >
              {personal.fullname || "Your Name"}
            </h1>
            <p
              className="mt-1 text-xs font-semibold uppercase tracking-[0.14em]"
              style={{ color: design.accent }}
            >
              {personal.role || "Professional Title"}
            </p>
          </div>
          {contactItems.length > 0 && (
            <p
              className={`text-xs text-slate-500 ${
                isAcademic ? "sm:max-w-xs sm:text-right" : "mt-2.5"
              }`}
            >
              {contactItems.join("  ·  ")}
            </p>
          )}
        </div>
      </header>

      <div className={`${density.pagePad} text-slate-700`}>
        <OrderedSections
          keys={design.sectionOrder}
          data={data}
          design={design}
          density={density}
          headingVariant="serif"
          labelOverrides={
            isAcademic
              ? {
                  summary: "Research Profile",
                  education: "Academic Degrees",
                  experiences: "Academic Appointments",
                  projects: "Selected Publications & Research",
                  skills: "Research Methods & Tools",
                }
              : {
                  summary: "Profile",
                  experiences: "Professional Experience",
                  skills: "Core Competencies",
                }
          }
        />
      </div>
    </div>
  );
};

/* ==========================================================================
   6. SWISS MINIMAL (`swiss-minimal`)
   Architectural 24% left section-label rail + 76% right content column
   separated by crisp hairline rules.
   ========================================================================== */
const SwissRailRow = ({ label, design, headingFont, children }) => (
  <div className="grid grid-cols-1 gap-2 border-t border-slate-200 pt-4 sm:grid-cols-[24%_76%] sm:gap-5 print:grid-cols-[24%_76%] print:gap-5">
    <h2
      className="cv-section-heading pt-0.5 text-[10.5px] font-bold uppercase tracking-[0.14em]"
      style={{ ...headingFont, color: design.accent }}
    >
      {label}
    </h2>
    <div className="min-w-0">{children}</div>
  </div>
);

export const SwissMinimalLayout = ({ data, design, variant = "" }) => {
  const density = getDensity(design.density);
  const { personal, contactItems } = data;
  const headingFont = { fontFamily: FONT_STACKS[design.fontHeading] };
  const isChambers = variant === "chambers";

  return (
    <div
      className={`${density.pagePad} space-y-5 text-slate-700`}
      style={{
        borderTop: isChambers
          ? `6px solid ${design.accentSecondary || design.accent}`
          : `4px solid ${design.accent}`,
      }}
    >
      <header
        className={`flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between ${
          isChambers ? "rounded-lg border border-slate-200 bg-slate-50 px-5 py-4" : ""
        }`}
      >
        <div>
          <h1
            className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
            style={headingFont}
          >
            {personal.fullname || "Your Name"}
          </h1>
          <p
            className={`mt-0.5 text-sm font-medium ${
              isChambers ? "text-blue-800" : "text-slate-500"
            }`}
          >
            {personal.role || "Professional Title"}
          </p>
        </div>
        {contactItems.length > 0 && (
          <div className="text-xs leading-relaxed text-slate-500 sm:max-w-xs sm:text-right">
            {contactItems.join(" · ")}
          </div>
        )}
      </header>

      <div className="space-y-4">
        {design.sectionOrder.map((key) => {
          if (!sectionHasContent(key, data)) return null;

          if (key === "customSections") {
            return data.customSections.map((item, idx) => (
              <SwissRailRow
                key={`custom-${idx}`}
                label={item.title || "Additional"}
                design={design}
                headingFont={headingFont}
              >
                <div className="cv-entry">
                  {hasText(item.details) && (
                    <Markdown className={`${density.bodyText} text-slate-600`}>
                      {item.details}
                    </Markdown>
                  )}
                </div>
              </SwissRailRow>
            ));
          }

          return (
            <SwissRailRow
              key={key}
              label={key === "summary" ? "Profile" : SECTION_LABELS[key]}
              design={design}
              headingFont={headingFont}
            >
              <SectionContent sectionKey={key} data={data} design={design} density={density} />
            </SwissRailRow>
          );
        })}
      </div>
    </div>
  );
};
