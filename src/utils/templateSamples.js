/**
 * Preview-only realistic sample resumes & style classifications for the
 * Templates Gallery and Preview Modal.
 *
 * IMPORTANT: Data in this module is strictly read-only for template visual
 * previews. It is NEVER persisted to user resumes, never passed to `/editor/new`,
 * and never sent to the backend.
 */

export const CV_STYLE_FILTERS = Object.freeze([
  "All",
  "Professional",
  "Modern",
  "Minimal",
  "Creative",
  "Academic",
  "Executive",
  "ATS-Friendly",
]);

const TEMPLATE_STYLE_MAP = {
  "china-executive-001": {
    primaryStyle: "Executive",
    styles: ["Executive", "Professional", "ATS-Friendly"],
  },
  "china-tech-002": {
    primaryStyle: "ATS-Friendly",
    styles: ["ATS-Friendly", "Modern", "Professional"],
  },
  "china-corporate-003": {
    primaryStyle: "Professional",
    styles: ["Professional", "Modern"],
  },
  "china-creative-004": {
    primaryStyle: "Creative",
    styles: ["Creative", "Modern"],
  },
  "china-finance-005": {
    primaryStyle: "Professional",
    styles: ["Professional", "ATS-Friendly", "Executive"],
  },
  "china-academic-006": {
    primaryStyle: "Academic",
    styles: ["Academic", "Professional"],
  },
  "china-sales-007": {
    primaryStyle: "Modern",
    styles: ["Modern", "Professional", "Creative"],
  },
  "china-minimal-008": {
    primaryStyle: "Minimal",
    styles: ["Minimal", "ATS-Friendly"],
  },
  "china-healthcare-009": {
    primaryStyle: "Professional",
    styles: ["Professional", "Executive"],
  },
  "china-legal-010": {
    primaryStyle: "Executive",
    styles: ["Executive", "Professional", "Minimal", "ATS-Friendly"],
  },
};

/** Maps any template (built-in or admin-created) to clear user-facing CV styles. */
export const getTemplateStyles = (template) => {
  if (template?.id && TEMPLATE_STYLE_MAP[template.id]) {
    return TEMPLATE_STYLE_MAP[template.id];
  }

  const tags = (template?.tags || []).map((t) => String(t).toLowerCase());
  const category = String(template?.category || "").toLowerCase();
  const layout = String(template?.design?.layout || "").toLowerCase();

  const styles = new Set();
  if (category.includes("exec") || layout === "executive") styles.add("Executive");
  if (category.includes("creative") || layout === "editorial-split") styles.add("Creative");
  if (tags.some((t) => t.includes("academic") || t.includes("research"))) styles.add("Academic");
  if (layout === "swiss-minimal" || tags.includes("minimal")) styles.add("Minimal");
  if (
    layout === "tech-compact" ||
    layout === "executive" ||
    tags.some((t) => t.includes("ats"))
  ) {
    styles.add("ATS-Friendly");
  }
  if (layout === "sidebar-left" || layout === "tech-compact") styles.add("Modern");
  styles.add("Professional");

  const list = [...styles];
  return {
    primaryStyle: list[0] || "Professional",
    styles: list,
  };
};

/**
 * Returns true when a user's saved resume has enough real body content to make
 * a meaningful layout preview (not just a blank or half-typed untitled draft).
 */
export const hasSubstantialResumeContent = (resume) => {
  if (!resume) return false;
  const hasRow = (rows) =>
    Array.isArray(rows) &&
    rows.some((row) =>
      Object.values(row || {}).some((v) => Boolean(String(v || "").trim())),
    );
  const hasExp = hasRow(resume.experiences);
  const hasEdu = hasRow(resume.education);
  const hasProj = hasRow(resume.projects);
  const hasSkills = String(resume.skills || "").trim().length >= 3;
  const hasSummary = String(resume.summary || resume.personalInfo?.about || "").trim().length >= 25;

  const filledSignals = [hasExp, hasEdu, hasProj, hasSkills, hasSummary].filter(Boolean).length;
  return filledSignals >= 2;
};

const SAMPLES_BY_ID = {
  "china-executive-001": {
    title: "Executive Operations Sample",
    personalInfo: {
      fullname: "Daniel Brooks",
      role: "VP of Operations & Strategy",
      email: "daniel.brooks@example.com",
      phone: "+1 (212) 555-0194",
      location: "New York, NY",
      website: "linkedin.com/in/danielbrooks",
    },
    summary:
      "Operations executive with 12+ years scaling multi-region SaaS organizations from $18M to $95M ARR while expanding gross delivery margin by 22 points and maintaining 97% enterprise retention.",
    experiences: [
      {
        role: "VP of Global Operations",
        company: "Meridian Cloud Systems",
        duration: "2021 – Present",
        summary:
          "Directed a 140-person global operations and customer delivery organization across North America and EMEA; reduced enterprise onboarding time by 38%.",
      },
      {
        role: "Director of Corporate Strategy",
        company: "Northbridge Enterprise Group",
        duration: "2017 – 2021",
        summary:
          "Led post-merger integration for 3 acquired SaaS units, delivering $6.4M in operational synergies two quarters ahead of board targets.",
      },
    ],
    education: [
      {
        school: "Wharton School, University of Pennsylvania",
        degree: "Master of Business Administration (MBA)",
        duration: "2015 – 2017",
      },
    ],
    skills:
      "Executive Strategy, P&L Ownership, Multi-Region Scaling, M&A Integration, Enterprise Operations, Board Reporting, OKR Governance",
    projects: [
      {
        title: "EMEA Expansion Playbook",
        tech: "Operations · Go-to-Market",
        details: "Launched London and Berlin delivery hubs scaling to $24M ARR within 18 months.",
      },
    ],
    certifications: [
      { name: "Six Sigma Black Belt", issuer: "ASQ", year: "2019" },
    ],
    languages: [
      { name: "English", level: "Native" },
      { name: "German", level: "Professional" },
    ],
    customSections: [],
  },

  "china-tech-002": {
    title: "Senior Backend Engineer Sample",
    personalInfo: {
      fullname: "Priya Nair",
      role: "Senior Backend Engineer",
      email: "priya.nair@example.dev",
      phone: "+1 (415) 555-0148",
      location: "San Francisco, CA",
      website: "github.com/priyanair-dev",
    },
    summary:
      "Distributed systems engineer specializing in high-throughput Node.js, Go, and PostgreSQL platforms serving 45M+ monthly API requests with 99.98% reliability.",
    experiences: [
      {
        role: "Senior Software Engineer",
        company: "CloudScale Labs",
        duration: "2022 – Present",
        summary:
          "Re-architected event ingestion pipeline using Kafka, Go, and Redis, cutting P99 API latency by 61% and reducing AWS compute spend by $180k/year.",
      },
      {
        role: "Software Engineer",
        company: "Veridian Technologies",
        duration: "2019 – 2022",
        summary:
          "Designed multi-tenant billing and webhook APIs in TypeScript and PostgreSQL supporting 4,200 B2B workspaces with automated CI/CD.",
      },
    ],
    education: [
      {
        school: "University of California, San Diego",
        degree: "B.S. in Computer Science",
        duration: "2015 – 2019",
      },
    ],
    skills:
      "TypeScript, Node.js, Go, PostgreSQL, Redis, Apache Kafka, Docker, Kubernetes, AWS, REST & GraphQL, System Design",
    projects: [
      {
        title: "PulseQueue — Distributed Rate Limiter",
        tech: "Go, Redis Lua, Prometheus",
        details:
          "Open-source sliding-window rate limiter handling 120k ops/sec across multi-region clusters.",
      },
    ],
    certifications: [
      { name: "AWS Certified Solutions Architect", issuer: "Amazon Web Services", year: "2023" },
    ],
    languages: [{ name: "English", level: "Fluent" }],
    customSections: [],
  },

  "china-corporate-003": {
    title: "Management Consultant Sample",
    personalInfo: {
      fullname: "Clara Lindholm",
      role: "Senior Management Consultant",
      email: "clara.lindholm@example.com",
      phone: "+41 44 555 01 72",
      location: "Zurich, Switzerland",
      website: "linkedin.com/in/claralindholm",
    },
    summary:
      "Advisory engagement manager partnering with Fortune 500 CFOs and COOs on supply-chain modernization, commercial pricing, and operating-model transformation.",
    experiences: [
      {
        role: "Engagement Manager",
        company: "Helvetia Strategy Advisory",
        duration: "2021 – Present",
        summary:
          "Led cross-border procurement transformation across 6 European manufacturing plants, unlocking $14.2M in recurring annual savings.",
      },
      {
        role: "Strategy Consultant",
        company: "Bering & Partners",
        duration: "2018 – 2021",
        summary:
          "Built commercial due-diligence models and market-entry roadmaps for DACH fintech and industrial clients.",
      },
    ],
    education: [
      {
        school: "ETH Zurich",
        degree: "M.Sc. in Management, Technology & Economics",
        duration: "2016 – 2018",
      },
    ],
    skills:
      "Corporate Strategy, Financial Modeling, Supply Chain Transformation, Stakeholder Management, SAP S/4HANA, SQL, Executive Presentations",
    projects: [
      {
        title: "DACH Pricing Optimization Program",
        tech: "Tableau, SQL, Excel",
        details: "Redesigned tiered enterprise pricing lifting net realization by 4.6%.",
      },
    ],
    certifications: [
      { name: "Project Management Professional (PMP)", issuer: "PMI", year: "2021" },
    ],
    languages: [
      { name: "English", level: "Fluent" },
      { name: "German", level: "Native" },
      { name: "French", level: "Working" },
    ],
    customSections: [],
  },

  "china-creative-004": {
    title: "Lead Product Designer Sample",
    personalInfo: {
      fullname: "Maya Lin-Carter",
      role: "Lead Product Designer",
      email: "maya.design@example.co",
      phone: "+44 20 7946 0821",
      location: "London, UK",
      website: "mayalincarter.design",
    },
    summary:
      "Systems-minded product designer crafting accessible B2B SaaS workspaces, multi-brand design systems, and research-backed onboarding flows that convert.",
    experiences: [
      {
        role: "Lead Product Designer",
        company: "Studio Loom Software",
        duration: "2022 – Present",
        summary:
          "Architected a 48-component accessible Figma & React design system adopted by 5 product squads; lifted new-user activation by 29%.",
      },
      {
        role: "Senior UX Designer",
        company: "Arcadia Digital",
        duration: "2019 – 2022",
        summary:
          "Ran 80+ enterprise discovery interviews to streamline analytics reporting workflows, cutting task completion time in half.",
      },
    ],
    education: [
      {
        school: "Goldsmiths, University of London",
        degree: "B.A. (Hons) Interaction Design",
        duration: "2015 – 2018",
      },
    ],
    skills:
      "Design Systems, Figma, UX Research, Interactive Prototyping, WCAG Accessibility, Information Architecture, Design Tokens",
    projects: [
      {
        title: "Kite UI — Open Accessibility Kit",
        tech: "Figma Variables, Storybook",
        details: "AA/AAA contrast token kit downloaded by 6,400+ product designers.",
      },
    ],
    certifications: [],
    languages: [{ name: "English", level: "Native" }],
    customSections: [],
  },

  "china-finance-005": {
    title: "Senior Financial Analyst Sample",
    personalInfo: {
      fullname: "Tariq Al-Mansoor, CFA",
      role: "Senior Financial Analyst",
      email: "tariq.cfa@example.com",
      phone: "+44 20 7946 0319",
      location: "London / Dubai",
      website: "linkedin.com/in/tariqalmansoor",
    },
    summary:
      "CFA charterholder with 7+ years of experience in LBO and DCF valuation, cross-border M&A modeling, and IFRS financial reporting across $1.4B in institutional portfolios.",
    experiences: [
      {
        role: "Senior Financial Analyst",
        company: "Crescent Capital Partners",
        duration: "2021 – Present",
        summary:
          "Built 3-statement LBO and sensitivity models for 14 mid-market acquisitions totaling $620M enterprise value; presented investment committee memos to managing partners.",
      },
      {
        role: "Audit & Assurance Associate",
        company: "Deloitte Financial Advisory",
        duration: "2018 – 2021",
        summary:
          "Executed IFRS statutory audits, internal control assessments, and variance reviews for 9 listed financial institutions.",
      },
    ],
    education: [
      {
        school: "London School of Economics (LSE)",
        degree: "B.Sc. in Accounting and Finance (First Class)",
        duration: "2015 – 2018",
      },
    ],
    skills:
      "DCF & LBO Modeling, IFRS Reporting, M&A Valuation, Bloomberg Terminal, Capital IQ, FP&A, Excel VBA, Risk Analysis",
    projects: [],
    certifications: [
      { name: "Chartered Financial Analyst (CFA)", issuer: "CFA Institute", year: "2022" },
    ],
    languages: [
      { name: "English", level: "Fluent" },
      { name: "Arabic", level: "Native" },
    ],
    customSections: [],
  },

  "china-academic-006": {
    title: "Academic Faculty Resume Sample",
    personalInfo: {
      fullname: "Dr. Elena Rostova",
      role: "Assistant Professor of Computer Science",
      email: "e.rostova@university.edu",
      phone: "+44 1865 550 192",
      location: "Oxford, United Kingdom",
      website: "scholar.example.edu/erostova",
    },
    summary:
      "Machine learning researcher investigating calibrated uncertainty and interpretable deep vision architectures for clinical diagnostics, with 18 peer-reviewed publications and £1.1M in funded research grants.",
    education: [
      {
        school: "University of Oxford",
        degree: "DPhil (Ph.D.) in Machine Learning — Distinction",
        duration: "2016 – 2020",
      },
      {
        school: "Imperial College London",
        degree: "MEng in Computing (First Class Honours)",
        duration: "2012 – 2016",
      },
    ],
    experiences: [
      {
        role: "Assistant Professor of Machine Learning",
        company: "Department of Computer Science, University of Oxford",
        duration: "2023 – Present",
        summary:
          "Principal Investigator leading 6 doctoral researchers; teach Graduate Statistical Learning (120 students) and Medical AI Seminar.",
      },
      {
        role: "Postdoctoral Research Fellow",
        company: "Cambridge Biomedical AI Lab",
        duration: "2020 – 2023",
        summary:
          "Published 6 first-author articles in NeurIPS, MICCAI, and Nature Digital Medicine on reliable radiology triage models.",
      },
    ],
    projects: [
      {
        title: "Selected Peer-Reviewed Publications",
        tech: "NeurIPS · MICCAI · Nature Digital Medicine",
        details:
          "Rostova et al. (2024), 'Conformal Calibration for Multi-Site Clinical Imaging', NeurIPS; Rostova & Patel (2023), 'Interpretable Chest Triage', Nature Digital Medicine.",
      },
    ],
    customSections: [
      {
        title: "Grants & Fellowships",
        details:
          "UKRI Future Leaders Fellowship (£640,000, PI, 2023–2026) · Wellcome Trust Seed Award (£180,000, Co-I, 2021–2023).",
      },
    ],
    certifications: [],
    skills:
      "PyTorch, Statistical Learning, Clinical Computer Vision, Bayesian Inference, Grant Writing, Scientific Computing, LaTeX",
    languages: [
      { name: "English", level: "Fluent" },
      { name: "French", level: "Reading" },
    ],
  },

  "china-sales-007": {
    title: "Revenue & Growth Lead Sample",
    personalInfo: {
      fullname: "Marcus Vance",
      role: "Enterprise Account Director",
      email: "marcus.vance@example.com",
      phone: "+1 (512) 555-0136",
      location: "Austin, TX",
      website: "linkedin.com/in/marcusvance",
    },
    summary:
      "Enterprise SaaS sales leader with 132% average annual quota attainment across 5 consecutive years, closing 6-figure multi-year agreements across FinTech and Logistics.",
    experiences: [
      {
        role: "Enterprise Account Director",
        company: "PulseCRM Cloud",
        duration: "2021 – Present",
        summary:
          "Closed $6.8M in net-new ARR over 24 months (#1 rep out of 42 globally); expanded average contract value from $48k to $135k via executive alignment.",
      },
      {
        role: "Senior Account Executive",
        company: "Veloce SaaS",
        duration: "2018 – 2021",
        summary:
          "Maintained 124% net revenue retention across 28 strategic enterprise accounts through structured quarterly business reviews.",
      },
    ],
    education: [
      {
        school: "University of Texas at Austin",
        degree: "B.B.A. in Marketing & Business Analytics",
        duration: "2014 – 2018",
      },
    ],
    skills:
      "Enterprise Sales, MEDDPICC, Strategic Negotiation, Pipeline Forecasting, Salesforce CRM, Executive QBRs, Account Expansion",
    projects: [
      {
        title: "Mid-Market to Enterprise Playbook",
        tech: "Sales Enablement · RevOps",
        details: "Co-authored outbound qualification guide adopted by 30+ AEs, shortening sales cycle by 19 days.",
      },
    ],
    certifications: [
      { name: "MEDDPICC Enterprise Mastery", issuer: "Force Management", year: "2022" },
    ],
    languages: [
      { name: "English", level: "Native" },
      { name: "Spanish", level: "Conversational" },
    ],
    customSections: [],
  },

  "china-minimal-008": {
    title: "Minimalist Product Manager Sample",
    personalInfo: {
      fullname: "Henrik Solberg",
      role: "Staff Product Manager",
      email: "henrik.solberg@example.io",
      phone: "+47 21 55 01 44",
      location: "Oslo, Norway",
      website: "henriksolberg.io",
    },
    summary:
      "Product leader focused on developer tooling, workflow automation, and product-led growth—turning complex infrastructure into intuitive self-serve software.",
    experiences: [
      {
        role: "Staff Product Manager",
        company: "Fjord Systems",
        duration: "2021 – Present",
        summary:
          "Launched self-serve team workspaces generating $4.2M net-new ARR within 12 months while lifting free-to-paid conversion from 3.1% to 6.8%.",
      },
      {
        role: "Product Manager, Platform APIs",
        company: "Krono Labs",
        duration: "2018 – 2021",
        summary:
          "Owned developer portal, SDK releases, and webhook reliability roadmap serving 12,000+ active engineering teams.",
      },
    ],
    education: [
      {
        school: "Norwegian University of Science & Technology (NTNU)",
        degree: "M.Sc. in Industrial Economics & Technology Management",
        duration: "2013 – 2018",
      },
    ],
    skills:
      "Product Strategy, PLG Monetization, Roadmapping, SQL & Amplitude, A/B Experimentation, Developer Experience, Stakeholder Alignment",
    projects: [
      {
        title: "Self-Serve Billing & Usage Metering",
        tech: "Stripe, Analytics, API Design",
        details: "Shipped transparent usage dashboards cutting billing support tickets by 44%.",
      },
    ],
    certifications: [],
    languages: [
      { name: "Norwegian", level: "Native" },
      { name: "English", level: "Fluent" },
    ],
    customSections: [],
  },

  "china-healthcare-009": {
    title: "Clinical Healthcare Sample",
    personalInfo: {
      fullname: "Dr. Nadia Chowdhury, MD",
      role: "Clinical Operations Lead",
      email: "nadia.md@example.org",
      phone: "+1 (617) 555-0182",
      location: "Boston, MA",
      website: "linkedin.com/in/drnadiachowdhury",
    },
    summary:
      "Board-certified internal medicine physician and clinical operations director specializing in quality improvement, EHR workflow modernization, and multidisciplinary patient safety programs.",
    experiences: [
      {
        role: "Director of Clinical Operations",
        company: "Harborview Medical Center",
        duration: "2021 – Present",
        summary:
          "Oversee outpatient clinical standards across 6 specialty clinics (95 clinicians); reduced average patient wait time by 27% and improved 30-day readmission rates.",
      },
      {
        role: "Attending Physician, Internal Medicine",
        company: "New England Health Network",
        duration: "2017 – 2021",
        summary:
          "Led Epic EHR clinical documentation redesign saving physicians 45 minutes per shift while achieving 98% Joint Commission compliance.",
      },
    ],
    education: [
      {
        school: "Johns Hopkins University School of Medicine",
        degree: "Doctor of Medicine (M.D.)",
        duration: "2010 – 2014",
      },
    ],
    skills:
      "Clinical Quality Improvement, Epic EHR Optimization, HIPAA Compliance, Patient Safety Protocols, Healthcare Analytics, Care Coordination",
    projects: [],
    certifications: [
      { name: "ABIM Board Certified — Internal Medicine", issuer: "ABIM", year: "2017" },
      { name: "Certified Professional in Healthcare Quality (CPHQ)", issuer: "NAHQ", year: "2022" },
    ],
    languages: [
      { name: "English", level: "Fluent" },
      { name: "Bengali", level: "Fluent" },
    ],
    customSections: [],
  },

  "china-legal-010": {
    title: "Corporate Legal Counsel Sample",
    personalInfo: {
      fullname: "Jonathan Vance-Reed, JD",
      role: "Senior Corporate Counsel",
      email: "j.vancereed@example.law",
      phone: "+1 (312) 555-0165",
      location: "Chicago, IL",
      website: "linkedin.com/in/jonathanvancereed",
    },
    summary:
      "Commercial and privacy counsel with 9+ years advising high-growth B2B technology companies on enterprise SaaS contracting, GDPR/CCPA compliance, and strategic M&A transactions.",
    experiences: [
      {
        role: "Senior Corporate Counsel",
        company: "Aegis Data Technologies",
        duration: "2021 – Present",
        summary:
          "Negotiated 240+ enterprise MSAs, DPAs, and strategic channel partnerships totaling $85M+ in contract value while cutting average legal turnaround from 9 days to 48 hours.",
      },
      {
        role: "Corporate & Technology Associate",
        company: "Sterling, Hale & Mercer LLP",
        duration: "2016 – 2021",
        summary:
          "Advised software and fintech clients on Series B–D venture financings, IP licensing, and cross-border regulatory risk.",
      },
    ],
    education: [
      {
        school: "University of Chicago Law School",
        degree: "Juris Doctor (J.D.) — Cum Laude",
        duration: "2013 – 2016",
      },
    ],
    skills:
      "Enterprise SaaS Contracting, GDPR & CCPA Privacy, Commercial Negotiations, M&A Due Diligence, IP Licensing, Regulatory Compliance",
    projects: [],
    certifications: [
      { name: "Admitted to Illinois State Bar", issuer: "Illinois Supreme Court", year: "2016" },
      { name: "CIPP/US Privacy Professional", issuer: "IAPP", year: "2021" },
    ],
    languages: [{ name: "English", level: "Native" }],
    customSections: [],
  },
};

/** Returns a realistic, role-tailored preview-only sample CV for any template. */
export const getSampleResumeForTemplate = (template) => {
  if (template?.id && SAMPLES_BY_ID[template.id]) {
    return SAMPLES_BY_ID[template.id];
  }
  const category = String(template?.category || "").toLowerCase();
  if (category.includes("tech")) return SAMPLES_BY_ID["china-tech-002"];
  if (category.includes("creative")) return SAMPLES_BY_ID["china-creative-004"];
  if (category.includes("corporate")) return SAMPLES_BY_ID["china-corporate-003"];
  return SAMPLES_BY_ID["china-executive-001"];
};
