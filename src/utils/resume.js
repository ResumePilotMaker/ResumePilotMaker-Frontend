import { DEFAULT_TEMPLATE_ID } from "./templates";

export const EMPTY_ROWS = {
  experiences: { company: "", role: "", duration: "", summary: "" },
  education: { school: "", degree: "", duration: "" },
  projects: { title: "", tech: "", details: "" },
  certifications: { name: "", issuer: "", year: "" },
  languages: { name: "", level: "" },
  customSections: { title: "", details: "" },
};

export const createEmptyRow = (section) => ({ ...EMPTY_ROWS[section] });

export const createEmptyResume = (templateId = DEFAULT_TEMPLATE_ID) => ({
  templateId: templateId || DEFAULT_TEMPLATE_ID,
  title: "Untitled Resume",
  personalInfo: {
    fullname: "",
    email: "",
    phone: "",
    location: "",
    website: "",
    role: "",
    about: "",
  },
  summary: "",
  skills: "",
  experiences: [],
  education: [],
  projects: [],
  certifications: [],
  languages: [],
  customSections: [],
});

export const normalizeResume = (resume, fallbackTemplateId) => {
  const base = createEmptyResume(
    resume?.templateId || fallbackTemplateId || DEFAULT_TEMPLATE_ID,
  );
  if (!resume) return base;

  const asArray = (value) => (Array.isArray(value) ? value : []);

  return {
    ...base,
    ...resume,
    templateId: resume.templateId || base.templateId,
    title: resume.title || base.title,
    personalInfo: { ...base.personalInfo, ...(resume.personalInfo || {}) },
    summary: resume.summary ?? "",
    skills: resume.skills ?? "",
    experiences: asArray(resume.experiences),
    education: asArray(resume.education),
    projects: asArray(resume.projects),
    certifications: asArray(resume.certifications),
    languages: asArray(resume.languages),
    customSections: asArray(resume.customSections),
  };
};

export const parseSkills = (skills) =>
  (skills || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export const isEmptyRow = (row) =>
  Object.values(row || {}).every((value) => !String(value || "").trim());

export const computeResumeCompletion = (resume) => {
  if (!resume) return 0;
  const personal = resume.personalInfo || {};
  const checks = [
    Boolean(String(personal.fullname || "").trim()),
    Boolean(String(personal.email || "").trim()),
    Boolean(String(personal.role || "").trim()),
    Boolean(String(resume.summary || personal.about || "").trim()),
    parseSkills(resume.skills).length > 0,
    Array.isArray(resume.experiences) &&
      resume.experiences.some((row) => !isEmptyRow(row)),
    Array.isArray(resume.education) &&
      resume.education.some((row) => !isEmptyRow(row)),
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
};
