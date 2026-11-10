import { useMemo, useState } from "react";
import { FaPlus, FaTrash } from "react-icons/fa";
import { Modal } from "../../components/common/Modal";
import { Button, StatusMessage } from "../../components/common/ui";
import { ChipInput, Select, TextArea, TextInput, Toggle } from "../../components/common/form";
import { TEMPLATE_CATEGORIES, slugify } from "./adminFormat";

/** Styling slots the resume renderer reads (see utils/templates.jsx). */
const STYLE_SLOTS = ["canvas", "header", "name", "role", "heading", "skillContainer", "skillBadge"];
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const toForm = (template) => ({
  id: template?.id ?? "",
  name: template?.name ?? "",
  category: template?.category ?? "Tech",
  layoutStyle: template?.layoutStyle ?? "modern",
  description: template?.description ?? "",
  tags: template?.tags ?? [],
  previewImage: template?.previewImage ?? "",
  popularity: String(template?.popularity ?? 0),
  version: String(template?.version ?? 1),
  isActive: template?.isActive ?? true,
  styling: Object.entries(template?.styling ?? Object.fromEntries(STYLE_SLOTS.map((s) => [s, ""])))
    .map(([key, value]) => ({ key, value })),
});

const validate = (form, isEdit) => {
  const errors = {};
  if (!isEdit && !SLUG_PATTERN.test(form.id)) errors.id = "Lowercase letters, numbers and single dashes only";
  if (!form.name.trim()) errors.name = "Name is required";
  if (!/^\d+$/.test(form.popularity)) errors.popularity = "Whole number ≥ 0";
  if (!/^[1-9]\d*$/.test(form.version)) errors.version = "Whole number ≥ 1";
  if (form.description.length > 500) errors.description = "500 characters max";
  const keys = form.styling.map((s) => s.key.trim()).filter(Boolean);
  if (new Set(keys).size !== keys.length) errors.styling = "Each styling slot can only appear once";
  return errors;
};

const toPayload = (form, isEdit) => {
  const styling = Object.fromEntries(
    form.styling.filter((s) => s.key.trim() && s.value.trim()).map((s) => [s.key.trim(), s.value.trim()]),
  );
  const body = {
    name: form.name.trim(),
    category: form.category,
    layoutStyle: form.layoutStyle.trim() || "modern",
    description: form.description.trim() || null,
    tags: form.tags,
    previewImage: form.previewImage.trim() || null,
    popularity: Number(form.popularity),
    version: Number(form.version),
    isActive: form.isActive,
    styling,
  };
  return isEdit ? body : { id: form.id, ...body };
};

/**
 * Create / edit a template. Create posts the full template; edit sends the
 * same shape minus the slug, which is immutable because resumes reference it.
 */
const TemplateFormModal = ({ open, template, templates = [], onClose, onSubmit, busy, serverErrors = {} }) => {
  const isEdit = Boolean(template);
  const [form, setForm] = useState(() => toForm(template));
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [errors, setErrors] = useState({});

  const copySources = useMemo(
    () => templates.filter((t) => t.id !== template?.id).map((t) => ({ value: t.id, label: `${t.name} (${t.category})` })),
    [templates, template],
  );

  const set = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "name" && !slugTouched && !isEdit) next.id = slugify(value);
      return next;
    });
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const setSlot = (index, patch) =>
    set("styling", form.styling.map((slot, i) => (i === index ? { ...slot, ...patch } : slot)));

  const copyStyling = (sourceId) => {
    const source = templates.find((t) => t.id === sourceId);
    if (source) set("styling", Object.entries(source.styling ?? {}).map(([key, value]) => ({ key, value })));
  };

  const submit = (event) => {
    event.preventDefault();
    const found = validate(form, isEdit);
    setErrors(found);
    if (Object.keys(found).length === 0) onSubmit(toPayload(form, isEdit));
  };

  const err = (key) => errors[key] || serverErrors[key];

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={busy}
      size="lg"
      title={isEdit ? `Edit "${template.name}"` : "New template"}
      description={isEdit ? `Slug: ${template.id}` : "Saved straight to the database and shown in the public catalogue when active."}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="template-form" disabled={busy}>
            {busy ? "Saving…" : isEdit ? "Save changes" : "Create template"}
          </Button>
        </>
      }
    >
      <form id="template-form" onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
        <TextInput label="Name" required value={form.name} onChange={(e) => set("name", e.target.value)} error={err("name")} data-autofocus maxLength={255} />
        <TextInput
          label="Template id (slug)"
          required={!isEdit}
          disabled={isEdit}
          value={form.id}
          onChange={(e) => {
            setSlugTouched(true);
            set("id", e.target.value.toLowerCase());
          }}
          error={err("id")}
          hint={isEdit ? "Cannot change: resumes reference it" : "Auto-generated from the name"}
          maxLength={191}
        />
        <Select label="Category" required value={form.category} onChange={(e) => set("category", e.target.value)} options={TEMPLATE_CATEGORIES} error={err("category")} />
        <TextInput label="Layout style" value={form.layoutStyle} onChange={(e) => set("layoutStyle", e.target.value)} hint="e.g. modern, classic, minimal" maxLength={100} />
        <TextArea className="sm:col-span-2" label="Description" rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} error={err("description")} maxLength={500} hint={`${form.description.length}/500`} />
        <div className="sm:col-span-2">
          <ChipInput label="Tags" values={form.tags} onChange={(tags) => set("tags", tags)} placeholder="Type a tag and press Enter" error={err("tags")} />
        </div>
        <TextInput label="Preview image" value={form.previewImage} onChange={(e) => set("previewImage", e.target.value)} placeholder="/templates/my-template.png" error={err("previewImage")} />
        <div className="grid grid-cols-2 gap-3">
          <TextInput label="Popularity" inputMode="numeric" value={form.popularity} onChange={(e) => set("popularity", e.target.value)} error={err("popularity")} />
          <TextInput label="Version" inputMode="numeric" value={form.version} onChange={(e) => set("version", e.target.value)} error={err("version")} />
        </div>
        <div className="sm:col-span-2">
          <Toggle checked={form.isActive} onChange={(value) => set("isActive", value)} label="Active" description="Inactive templates are hidden from the public catalogue." />
        </div>

        <fieldset className="sm:col-span-2 rounded-2xl border border-slate-200 p-4">
          <legend className="px-1 text-sm font-semibold text-slate-700">Styling (Tailwind classes per slot)</legend>
          {copySources.length > 0 && (
            <Select
              className="mb-4"
              label="Start from an existing template"
              value=""
              onChange={(e) => copyStyling(e.target.value)}
              options={copySources}
              placeholder="Copy styling from…"
            />
          )}
          {err("styling") && <StatusMessage className="mb-3">{err("styling")}</StatusMessage>}
          <div className="space-y-2">
            {form.styling.map((slot, index) => (
              <div key={index} className="grid grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)_auto] gap-2">
                <input
                  aria-label="Slot name"
                  list="style-slots"
                  value={slot.key}
                  onChange={(e) => setSlot(index, { key: e.target.value })}
                  className="w-full min-w-0 rounded-lg border border-slate-200 px-2.5 py-2 font-mono text-xs focus:border-blue-500 focus:outline-none"
                />
                <input
                  aria-label={`Classes for ${slot.key || "slot"}`}
                  value={slot.value}
                  onChange={(e) => setSlot(index, { value: e.target.value })}
                  placeholder="bg-white p-8 …"
                  className="w-full min-w-0 rounded-lg border border-slate-200 px-2.5 py-2 font-mono text-xs focus:border-blue-500 focus:outline-none"
                />
                <button type="button" aria-label="Remove slot" onClick={() => set("styling", form.styling.filter((_, i) => i !== index))} className="rounded-lg px-2.5 text-slate-400 hover:bg-red-50 hover:text-red-600">
                  <FaTrash className="text-xs" />
                </button>
              </div>
            ))}
            <datalist id="style-slots">
              {STYLE_SLOTS.map((s) => <option key={s} value={s} />)}
            </datalist>
          </div>
          <Button variant="ghost" className="mt-2" onClick={() => set("styling", [...form.styling, { key: "", value: "" }])}>
            <FaPlus /> Add slot
          </Button>
        </fieldset>
      </form>
    </Modal>
  );
};

export default TemplateFormModal;
