import { memo, useCallback, useMemo, useState } from "react";
import {
  AlignLeft,
  Award,
  Briefcase,
  FolderKanban,
  Globe,
  GraduationCap,
  Layers,
  Sparkles,
  User,
} from "lucide-react";
import { parseSkills } from "../../utils/resume";
import { ChipInput } from "../common/form";
import Field from "./Field";
import SectionCard, { EmptyHint, RepeatableRow } from "./SectionCard";

const ALL_SECTION_KEYS = [
  "personal",
  "summary",
  "experiences",
  "education",
  "skills",
  "projects",
  "certifications",
  "languages",
  "customSections",
];

const DEFAULT_OPEN = {
  personal: true,
  summary: true,
  experiences: true,
  education: true,
  skills: true,
  projects: false,
  certifications: false,
  languages: false,
  customSections: false,
};

/**
 * All 9 editable sections of the resume in one clean continuous scrollable
 * column. Controlled and stateless with respect to resume data; only local
 * expand/collapse and markdown preview states live here.
 */
const ResumeForm = memo(function ResumeForm({
  resume,
  onFieldChange,
  onPersonalInfoChange,
  onRowChange,
  onAddRow,
  onRemoveRow,
  onMoveRow,
}) {
  const [open, setOpen] = useState(DEFAULT_OPEN);
  const toggle = (key) => setOpen((prev) => ({ ...prev, [key]: !prev[key] }));

  const allExpanded = ALL_SECTION_KEYS.every((key) => Boolean(open[key]));
  const toggleAll = () => {
    const nextValue = !allExpanded;
    if (nextValue) {
      setOpen(
        Object.fromEntries(ALL_SECTION_KEYS.map((key) => [key, true])),
      );
    } else {
      setOpen(DEFAULT_OPEN);
    }
  };

  const [previews, setPreviews] = useState({});
  const togglePreview = useCallback((key) => {
    setPreviews((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const skillList = useMemo(() => parseSkills(resume.skills), [resume.skills]);

  const handleSkillsChange = useCallback(
    (nextSkills) => {
      onFieldChange("skills", nextSkills.join(", "));
    },
    [onFieldChange],
  );

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={toggleAll}
          className="text-xs font-semibold text-brand-600 transition hover:text-brand-700 hover:underline"
        >
          {allExpanded ? "Collapse extra sections" : "Expand all sections"}
        </button>
      </div>

      <SectionCard
        title="Personal Information"
        icon={<User className="h-4 w-4" aria-hidden="true" />}
        isOpen={open.personal}
        onToggle={() => toggle("personal")}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Full name"
            value={resume.personalInfo.fullname}
            onChange={(v) => onPersonalInfoChange("fullname", v)}
            placeholder="Your full name"
          />
          <Field
            label="Job title"
            value={resume.personalInfo.role}
            onChange={(v) => onPersonalInfoChange("role", v)}
            placeholder="Target job title"
          />
          <Field
            label="Email"
            type="email"
            value={resume.personalInfo.email}
            onChange={(v) => onPersonalInfoChange("email", v)}
            placeholder="you@example.com"
          />
          <Field
            label="Phone"
            value={resume.personalInfo.phone}
            onChange={(v) => onPersonalInfoChange("phone", v)}
            placeholder="+1 (555) 123-4567"
          />
          <Field
            label="Location"
            value={resume.personalInfo.location}
            onChange={(v) => onPersonalInfoChange("location", v)}
            placeholder="City, Country"
          />
          <Field
            label="Website / LinkedIn"
            value={resume.personalInfo.website}
            onChange={(v) => onPersonalInfoChange("website", v)}
            placeholder="linkedin.com/in/username"
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Professional Summary"
        icon={<AlignLeft className="h-4 w-4" aria-hidden="true" />}
        isOpen={open.summary}
        onToggle={() => toggle("summary")}
      >
        <Field
          value={resume.summary}
          onChange={(v) => onFieldChange("summary", v)}
          rows={4}
          markdown
          isPreview={previews.summary}
          onTogglePreview={() => togglePreview("summary")}
          placeholder="Summarize your core experience and key strengths."
        />
      </SectionCard>

      <SectionCard
        title="Experience"
        icon={<Briefcase className="h-4 w-4" aria-hidden="true" />}
        count={resume.experiences.length}
        isOpen={open.experiences}
        onToggle={() => toggle("experiences")}
        onAdd={() => onAddRow("experiences")}
      >
        {resume.experiences.length === 0 ? (
          <EmptyHint>No experience added yet.</EmptyHint>
        ) : (
          resume.experiences.map((item, index) => (
            <RepeatableRow
              key={index}
              index={index}
              total={resume.experiences.length}
              onRemove={(i) => onRemoveRow("experiences", i)}
              onMove={(from, to) => onMoveRow("experiences", from, to)}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="Company"
                  value={item.company}
                  onChange={(v) => onRowChange("experiences", index, "company", v)}
                  placeholder="Company name"
                />
                <Field
                  label="Role"
                  value={item.role}
                  onChange={(v) => onRowChange("experiences", index, "role", v)}
                  placeholder="Job title"
                />
              </div>
              <Field
                label="Duration"
                value={item.duration}
                onChange={(v) => onRowChange("experiences", index, "duration", v)}
                placeholder="Jan 2022 – Present"
              />
              <Field
                label="Highlights"
                rows={3}
                markdown
                isPreview={previews[`experiences.${index}.summary`]}
                onTogglePreview={() => togglePreview(`experiences.${index}.summary`)}
                value={item.summary}
                onChange={(v) => onRowChange("experiences", index, "summary", v)}
                placeholder="- Key achievement or responsibility"
              />
            </RepeatableRow>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="Education"
        icon={<GraduationCap className="h-4 w-4" aria-hidden="true" />}
        count={resume.education.length}
        isOpen={open.education}
        onToggle={() => toggle("education")}
        onAdd={() => onAddRow("education")}
      >
        {resume.education.length === 0 ? (
          <EmptyHint>No education added yet.</EmptyHint>
        ) : (
          resume.education.map((item, index) => (
            <RepeatableRow
              key={index}
              index={index}
              total={resume.education.length}
              onRemove={(i) => onRemoveRow("education", i)}
              onMove={(from, to) => onMoveRow("education", from, to)}
            >
              <Field
                label="Institution"
                value={item.school}
                onChange={(v) => onRowChange("education", index, "school", v)}
                placeholder="University or school name"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="Degree"
                  value={item.degree}
                  onChange={(v) => onRowChange("education", index, "degree", v)}
                  placeholder="B.Sc. Computer Science"
                />
                <Field
                  label="Duration"
                  value={item.duration}
                  onChange={(v) => onRowChange("education", index, "duration", v)}
                  placeholder="2018 – 2022"
                />
              </div>
            </RepeatableRow>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="Skills"
        icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
        count={skillList.length}
        isOpen={open.skills}
        onToggle={() => toggle("skills")}
      >
        <ChipInput
          values={skillList}
          onChange={handleSkillsChange}
          placeholder="Type a skill and press Enter"
        />
      </SectionCard>

      <SectionCard
        title="Projects"
        icon={<FolderKanban className="h-4 w-4" aria-hidden="true" />}
        count={resume.projects.length}
        isOpen={open.projects}
        onToggle={() => toggle("projects")}
        onAdd={() => onAddRow("projects")}
      >
        {resume.projects.length === 0 ? (
          <EmptyHint>No projects added yet.</EmptyHint>
        ) : (
          resume.projects.map((item, index) => (
            <RepeatableRow
              key={index}
              index={index}
              total={resume.projects.length}
              onRemove={(i) => onRemoveRow("projects", i)}
              onMove={(from, to) => onMoveRow("projects", from, to)}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="Project title"
                  value={item.title}
                  onChange={(v) => onRowChange("projects", index, "title", v)}
                  placeholder="Project name"
                />
                <Field
                  label="Technologies"
                  value={item.tech}
                  onChange={(v) => onRowChange("projects", index, "tech", v)}
                  placeholder="React, Node.js, SQL"
                />
              </div>
              <Field
                label="Details"
                rows={3}
                markdown
                isPreview={previews[`projects.${index}.details`]}
                onTogglePreview={() => togglePreview(`projects.${index}.details`)}
                value={item.details}
                onChange={(v) => onRowChange("projects", index, "details", v)}
                placeholder="Brief summary and measurable impact"
              />
            </RepeatableRow>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="Certifications"
        icon={<Award className="h-4 w-4" aria-hidden="true" />}
        count={resume.certifications.length}
        isOpen={open.certifications}
        onToggle={() => toggle("certifications")}
        onAdd={() => onAddRow("certifications")}
      >
        {resume.certifications.length === 0 ? (
          <EmptyHint>No certifications added yet.</EmptyHint>
        ) : (
          resume.certifications.map((item, index) => (
            <RepeatableRow
              key={index}
              index={index}
              total={resume.certifications.length}
              onRemove={(i) => onRemoveRow("certifications", i)}
              onMove={(from, to) => onMoveRow("certifications", from, to)}
            >
              <Field
                label="Certification name"
                value={item.name}
                onChange={(v) => onRowChange("certifications", index, "name", v)}
                placeholder="Certification title"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="Issuer"
                  value={item.issuer}
                  onChange={(v) => onRowChange("certifications", index, "issuer", v)}
                  placeholder="Issuing organization"
                />
                <Field
                  label="Year"
                  value={item.year}
                  onChange={(v) => onRowChange("certifications", index, "year", v)}
                  placeholder="2024"
                />
              </div>
            </RepeatableRow>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="Languages"
        icon={<Globe className="h-4 w-4" aria-hidden="true" />}
        count={resume.languages.length}
        isOpen={open.languages}
        onToggle={() => toggle("languages")}
        onAdd={() => onAddRow("languages")}
      >
        {resume.languages.length === 0 ? (
          <EmptyHint>No languages added yet.</EmptyHint>
        ) : (
          resume.languages.map((item, index) => (
            <RepeatableRow
              key={index}
              index={index}
              total={resume.languages.length}
              onRemove={(i) => onRemoveRow("languages", i)}
              onMove={(from, to) => onMoveRow("languages", from, to)}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="Language"
                  value={item.name}
                  onChange={(v) => onRowChange("languages", index, "name", v)}
                  placeholder="English"
                />
                <Field
                  label="Proficiency"
                  value={item.level}
                  onChange={(v) => onRowChange("languages", index, "level", v)}
                  placeholder="Fluent"
                />
              </div>
            </RepeatableRow>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="Custom Sections"
        icon={<Layers className="h-4 w-4" aria-hidden="true" />}
        count={resume.customSections.length}
        isOpen={open.customSections}
        onToggle={() => toggle("customSections")}
        onAdd={() => onAddRow("customSections")}
      >
        {resume.customSections.length === 0 ? (
          <EmptyHint>No custom sections added yet.</EmptyHint>
        ) : (
          resume.customSections.map((item, index) => (
            <RepeatableRow
              key={index}
              index={index}
              total={resume.customSections.length}
              onRemove={(i) => onRemoveRow("customSections", i)}
              onMove={(from, to) => onMoveRow("customSections", from, to)}
            >
              <Field
                label="Section title"
                value={item.title}
                onChange={(v) => onRowChange("customSections", index, "title", v)}
                placeholder="Awards, Publications, Volunteering"
              />
              <Field
                label="Details"
                rows={3}
                markdown
                isPreview={previews[`customSections.${index}.details`]}
                onTogglePreview={() => togglePreview(`customSections.${index}.details`)}
                value={item.details}
                onChange={(v) => onRowChange("customSections", index, "details", v)}
                placeholder="Enter section details"
              />
            </RepeatableRow>
          ))
        )}
      </SectionCard>
    </div>
  );
});

export default ResumeForm;
