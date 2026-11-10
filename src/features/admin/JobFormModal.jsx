import { useCallback, useState } from "react";
import { adminApi } from "../../services/platform";
import { useApiQuery } from "../../hooks/useApiQuery";
import { Modal } from "../../components/common/Modal";
import { Button } from "../../components/common/ui";
import { ChipInput, Select, TextArea, TextInput } from "../../components/common/form";
import { WORK_MODES, toDateInput } from "./adminFormat";

const FIELDS = ["company_name", "domain", "job_title", "description", "required_skills", "location", "work_mode", "application_deadline"];

const toForm = (job) => ({
  company_name: job?.company_name ?? "",
  domain: job?.domain ?? "",
  job_title: job?.job_title ?? "",
  description: job?.description ?? "",
  required_skills: job?.required_skills ?? [],
  location: job?.city ?? "Dhaka",
  work_mode: job?.work_mode ?? "On-site",
  application_deadline: toDateInput(job?.application_deadline) || toDateInput(Date.now() + 30 * 86400000),
});

const validate = (form) => {
  const errors = {};
  if (!form.company_name.trim()) errors.company_name = "Company is required";
  if (!form.job_title.trim()) errors.job_title = "Job title is required";
  if (!form.domain) errors.domain = "Choose a domain";
  if (form.required_skills.length === 0) errors.required_skills = "Add at least one required skill";
  if (!form.application_deadline) errors.application_deadline = "Pick a deadline";
  if (!form.location.trim()) errors.location = "Location is required";
  return errors;
};

/**
 * Create / edit a job circular. On edit only changed fields are sent (the API
 * does partial updates). Skill suggestions come from the chosen domain's
 * benchmark skills so circulars and CV analysis use the same vocabulary.
 */
const JobFormModal = ({ open, job, domains, onClose, onSubmit, busy, serverErrors = {} }) => {
  const isEdit = Boolean(job);
  const [form, setForm] = useState(() => toForm(job));
  const [errors, setErrors] = useState({});

  const skillsQuery = useApiQuery(
    useCallback(() => adminApi.getDomain(form.domain), [form.domain]),
    (d) => d.skills.map((s) => s.skill_name),
    { enabled: Boolean(form.domain) },
  );

  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const submit = (event) => {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    const clean = {
      ...form,
      company_name: form.company_name.trim(),
      job_title: form.job_title.trim(),
      description: form.description.trim(),
      location: form.location.trim(),
    };
    if (!isEdit) {
      onSubmit(clean);
      return;
    }
    const original = toForm(job);
    const changes = Object.fromEntries(
      FIELDS.filter((key) => JSON.stringify(clean[key]) !== JSON.stringify(original[key])).map((key) => [key, clean[key]]),
    );
    if (Object.keys(changes).length === 0) {
      onClose();
      return;
    }
    onSubmit(changes);
  };

  const err = (key) => errors[key] || serverErrors[key];

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={busy}
      size="lg"
      title={isEdit ? "Edit job circular" : "New job circular"}
      description={isEdit ? `${job.job_title} · ${job.company_name}` : "Published to the career assistant immediately until its deadline passes."}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="job-form" disabled={busy}>{busy ? "Saving…" : isEdit ? "Save changes" : "Publish circular"}</Button>
        </>
      }
    >
      <form id="job-form" onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
        <TextInput label="Job title" required value={form.job_title} onChange={(e) => set("job_title", e.target.value)} error={err("job_title")} data-autofocus maxLength={255} />
        <TextInput label="Company" required value={form.company_name} onChange={(e) => set("company_name", e.target.value)} error={err("company_name")} maxLength={255} />
        <Select
          label="Domain"
          required
          value={form.domain}
          onChange={(e) => set("domain", e.target.value)}
          options={domains}
          placeholder="Choose a domain"
          error={err("domain")}
          hint="Missing one? Create it under Domains & skills."
        />
        <div className="grid grid-cols-2 gap-3">
          <Select label="Work mode" value={form.work_mode} onChange={(e) => set("work_mode", e.target.value)} options={WORK_MODES} />
          <TextInput label="Location" required value={form.location} onChange={(e) => set("location", e.target.value)} error={err("location")} maxLength={255} />
        </div>
        <div className="sm:col-span-2">
          <ChipInput
            label="Required skills"
            required
            values={form.required_skills}
            onChange={(skills) => set("required_skills", skills)}
            suggestions={skillsQuery.data ?? []}
            placeholder={form.domain ? "Type or pick a skill, press Enter" : "Choose a domain for suggestions"}
            error={err("required_skills")}
            hint="Candidates are matched against these skills (max 30)."
          />
        </div>
        <TextInput label="Application deadline" type="date" required value={form.application_deadline} onChange={(e) => set("application_deadline", e.target.value)} error={err("application_deadline")} />
        <TextArea className="sm:col-span-2" label="Description" rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} maxLength={20000} placeholder="Responsibilities, requirements, benefits…" />
      </form>
    </Modal>
  );
};

export default JobFormModal;
