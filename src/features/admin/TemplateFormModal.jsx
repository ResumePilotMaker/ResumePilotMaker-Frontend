import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Plus, Trash2 } from "lucide-react";
import { Modal } from "../../components/common/Modal";
import { Button, StatusMessage } from "../../components/common/ui";
import {
  ChipInput,
  Select,
  TextArea,
  TextInput,
  Toggle,
} from "../../components/common/form";
import {
  DEFAULT_DESIGN,
  FONT_STACKS,
  LAYOUT_LABELS,
  resolveTemplateDesign,
} from "../../utils/templates";
import TemplateThumbnail from "../../components/templates/TemplateThumbnail";
import { TEMPLATE_CATEGORIES, slugify } from "./adminFormat";

const STYLE_SLOTS = [
  "canvas",
  "header",
  "name",
  "role",
  "heading",
  "skillContainer",
  "skillBadge",
];
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

const LAYOUT_OPTIONS = Object.entries(LAYOUT_LABELS).map(([value, label]) => ({
  value,
  label,
}));
const FONT_OPTIONS = Object.keys(FONT_STACKS);
const SKILL_STYLE_OPTIONS = [
  { value: "pills", label: "Pills" },
  { value: "tags", label: "Tags" },
  { value: "bordered", label: "Bordered" },
  { value: "inline", label: "Inline text" },
];
const DENSITY_OPTIONS = [
  { value: "compact", label: "Compact" },
  { value: "comfortable", label: "Comfortable" },
  { value: "spacious", label: "Spacious" },
];

const toForm = (template) => {
  const design = template ? resolveTemplateDesign(template) : { ...DEFAULT_DESIGN };
  return {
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
    design: {
      layout: design.layout,
      accent: design.accent,
      accentSecondary: design.accentSecondary,
      surfaceTint: design.surfaceTint,
      headerBg: design.headerBg,
      headerText: design.headerText,
      fontHeading: design.fontHeading,
      fontBody: design.fontBody,
      skillStyle: design.skillStyle,
      density: design.density,
    },
    styling: Object.entries(
      template?.styling ?? Object.fromEntries(STYLE_SLOTS.map((s) => [s, ""])),
    ).map(([key, value]) => ({ key, value })),
  };
};

const validate = (form, isEdit) => {
  const errors = {};
  if (!isEdit && !SLUG_PATTERN.test(form.id))
    errors.id = "Lowercase letters, numbers and single dashes only";
  if (!form.name.trim()) errors.name = "Name is required";
  if (!/^\d+$/.test(form.popularity)) errors.popularity = "Whole number ≥ 0";
  if (!/^[1-9]\d*$/.test(form.version)) errors.version = "Whole number ≥ 1";
  if (form.description.length > 500) errors.description = "500 characters max";

  for (const key of [
    "accent",
    "accentSecondary",
    "surfaceTint",
    "headerBg",
    "headerText",
  ]) {
    if (!HEX_COLOR.test(String(form.design[key] || "").trim())) {
      errors[`design.${key}`] = "Use a 6-digit hex color like #2563EB";
    }
  }

  const keys = form.styling.map((s) => s.key.trim()).filter(Boolean);
  if (new Set(keys).size !== keys.length)
    errors.styling = "Each styling slot can only appear once";
  return errors;
};

const toPayload = (form, isEdit) => {
  const styling = Object.fromEntries(
    form.styling
      .filter((s) => s.key.trim() && s.value.trim())
      .map((s) => [s.key.trim(), s.value.trim()]),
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
    design: { ...form.design },
    styling,
  };
  return isEdit ? body : { id: form.id, ...body };
};

const ColorTokenField = ({ label, value, onChange, error }) => (
  <div>
    <label className="mb-1 block text-xs font-semibold text-slate-700">
      {label}
    </label>
    <div className="flex items-center gap-2">
      <input
        type="color"
        aria-label={`${label} color picker`}
        value={HEX_COLOR.test(value) ? value : "#2563EB"}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        className="h-9 w-10 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
      />
      <input
        type="text"
        aria-label={`${label} hex value`}
        value={value}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        maxLength={7}
        placeholder="#2563EB"
        className={`w-full min-w-0 rounded-lg border bg-white px-2.5 py-2 font-mono text-xs text-slate-800 focus:outline-none focus:ring-4 ${
          error
            ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
            : "border-slate-200 focus:border-brand-500 focus:ring-brand-500/15"
        }`}
      />
    </div>
    {error && <p className="mt-1 text-[11px] font-medium text-red-600">{error}</p>}
  </div>
);

/**
 * Create / edit a template with structured `design` tokens and an architectural
 * live preview (zero dummy personal data).
 */
const TemplateFormModal = ({
  open,
  template,
  templates = [],
  onClose,
  onSubmit,
  busy,
  serverErrors = {},
}) => {
  const isEdit = Boolean(template);
  const [form, setForm] = useState(() => toForm(template));
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [showAdvancedCss, setShowAdvancedCss] = useState(false);
  const [errors, setErrors] = useState({});

  const copySources = useMemo(
    () =>
      templates
        .filter((t) => t.id !== template?.id)
        .map((t) => ({ value: t.id, label: `${t.name} (${t.category})` })),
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

  const setDesign = (key, value) => {
    setForm((prev) => ({
      ...prev,
      design: { ...prev.design, [key]: value },
    }));
    setErrors((prev) => ({ ...prev, [`design.${key}`]: undefined }));
  };

  const setSlot = (index, patch) =>
    set(
      "styling",
      form.styling.map((slot, i) =>
        i === index ? { ...slot, ...patch } : slot,
      ),
    );

  const copyPreset = (sourceId) => {
    const source = templates.find((t) => t.id === sourceId);
    if (!source) return;
    const resolved = resolveTemplateDesign(source);
    setForm((prev) => ({
      ...prev,
      design: {
        layout: resolved.layout,
        accent: resolved.accent,
        accentSecondary: resolved.accentSecondary,
        surfaceTint: resolved.surfaceTint,
        headerBg: resolved.headerBg,
        headerText: resolved.headerText,
        fontHeading: resolved.fontHeading,
        fontBody: resolved.fontBody,
        skillStyle: resolved.skillStyle,
        density: resolved.density,
      },
      styling: Object.entries(source.styling ?? {}).map(([key, value]) => ({
        key,
        value,
      })),
    }));
  };

  const submit = (event) => {
    event.preventDefault();
    const found = validate(form, isEdit);
    setErrors(found);
    if (Object.keys(found).length === 0) onSubmit(toPayload(form, isEdit));
  };

  const err = (key) => errors[key] || serverErrors[key];

  const livePreviewTemplate = useMemo(
    () => ({
      id: form.id || "preview",
      name: form.name || "Untitled Template",
      category: form.category,
      design: form.design,
    }),
    [form.category, form.design, form.id, form.name],
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={busy}
      size="xl"
      title={isEdit ? `Edit "${template.name}"` : "New template"}
      description={
        isEdit
          ? `Slug: ${template.id}`
          : "Configure metadata and structured design tokens."
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="template-form" disabled={busy}>
            {busy ? "Saving..." : isEdit ? "Save changes" : "Create template"}
          </Button>
        </>
      }
    >
      <form
        id="template-form"
        onSubmit={submit}
        noValidate
        className="grid gap-6 lg:grid-cols-12"
      >
        {/* Left: Metadata & Visual Design Controls */}
        <div className="space-y-5 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="Name"
              required
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              error={err("name")}
              data-autofocus
              maxLength={255}
            />
            <TextInput
              label="Template ID (slug)"
              required={!isEdit}
              disabled={isEdit}
              value={form.id}
              onChange={(e) => {
                setSlugTouched(true);
                set("id", e.target.value.toLowerCase());
              }}
              error={err("id")}
              hint={
                isEdit
                  ? "Immutable: referenced by resumes"
                  : "Auto-generated from name"
              }
              maxLength={191}
            />
            <Select
              label="Category"
              required
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              options={TEMPLATE_CATEGORIES}
              error={err("category")}
            />
            <TextInput
              label="Layout style label"
              value={form.layoutStyle}
              onChange={(e) => set("layoutStyle", e.target.value)}
              hint="e.g. Executive • Masthead"
              maxLength={100}
            />
            <TextArea
              className="sm:col-span-2"
              label="Description"
              rows={2}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              error={err("description")}
              maxLength={500}
              labelRight={
                <span className="text-[11px] tabular-nums text-slate-400">
                  {form.description.length}/500
                </span>
              }
            />
            <div className="sm:col-span-2">
              <ChipInput
                label="Tags"
                values={form.tags}
                onChange={(tags) => set("tags", tags)}
                placeholder="Type a tag and press Enter"
                error={err("tags")}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <TextInput
                label="Popularity"
                inputMode="numeric"
                value={form.popularity}
                onChange={(e) => set("popularity", e.target.value)}
                error={err("popularity")}
              />
              <TextInput
                label="Version"
                inputMode="numeric"
                value={form.version}
                onChange={(e) => set("version", e.target.value)}
                error={err("version")}
              />
            </div>
            <div className="flex items-end pb-1">
              <Toggle
                checked={form.isActive}
                onChange={(value) => set("isActive", value)}
                label="Active in catalogue"
              />
            </div>
          </div>

          {/* Structured Visual Design Tokens */}
          <fieldset className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <legend className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Visual Design Tokens
              </legend>
              {copySources.length > 0 && (
                <select
                  aria-label="Copy design preset from existing template"
                  value=""
                  onChange={(e) => copyPreset(e.target.value)}
                  className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 focus:border-brand-500 focus:outline-none"
                >
                  <option value="">Copy preset from...</option>
                  {copySources.map((src) => (
                    <option key={src.value} value={src.value}>
                      {src.label}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {err("design") && <StatusMessage>{err("design")}</StatusMessage>}

            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                label="Layout Structure"
                value={form.design.layout}
                onChange={(e) => setDesign("layout", e.target.value)}
                options={LAYOUT_OPTIONS}
              />
              <Select
                label="Skill Badge Style"
                value={form.design.skillStyle}
                onChange={(e) => setDesign("skillStyle", e.target.value)}
                options={SKILL_STYLE_OPTIONS}
              />
              <Select
                label="Heading Font"
                value={form.design.fontHeading}
                onChange={(e) => setDesign("fontHeading", e.target.value)}
                options={FONT_OPTIONS}
              />
              <Select
                label="Body Font"
                value={form.design.fontBody}
                onChange={(e) => setDesign("fontBody", e.target.value)}
                options={FONT_OPTIONS}
              />
              <Select
                label="Spacing Density"
                value={form.design.density}
                onChange={(e) => setDesign("density", e.target.value)}
                options={DENSITY_OPTIONS}
              />
              <ColorTokenField
                label="Primary Accent"
                value={form.design.accent}
                onChange={(v) => setDesign("accent", v)}
                error={err("design.accent")}
              />
              <ColorTokenField
                label="Header Background"
                value={form.design.headerBg}
                onChange={(v) => setDesign("headerBg", v)}
                error={err("design.headerBg")}
              />
              <ColorTokenField
                label="Header Text"
                value={form.design.headerText}
                onChange={(v) => setDesign("headerText", v)}
                error={err("design.headerText")}
              />
              <ColorTokenField
                label="Surface Tint"
                value={form.design.surfaceTint}
                onChange={(v) => setDesign("surfaceTint", v)}
                error={err("design.surfaceTint")}
              />
              <ColorTokenField
                label="Secondary Accent"
                value={form.design.accentSecondary}
                onChange={(v) => setDesign("accentSecondary", v)}
                error={err("design.accentSecondary")}
              />
            </div>
          </fieldset>

          {/* Collapsible Legacy CSS Slots */}
          <div className="rounded-xl border border-slate-200 bg-white">
            <button
              type="button"
              onClick={() => setShowAdvancedCss((v) => !v)}
              aria-expanded={showAdvancedCss}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              <span>Advanced legacy CSS slots</span>
              {showAdvancedCss ? (
                <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
              )}
            </button>

            {showAdvancedCss && (
              <div className="space-y-3 border-t border-slate-100 p-4">
                {err("styling") && <StatusMessage>{err("styling")}</StatusMessage>}
                <div className="space-y-2">
                  {form.styling.map((slot, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_auto] gap-2"
                    >
                      <input
                        aria-label="Slot name"
                        list="style-slots"
                        value={slot.key}
                        onChange={(e) =>
                          setSlot(index, { key: e.target.value })
                        }
                        className="w-full min-w-0 rounded-lg border border-slate-200 px-2.5 py-2 font-mono text-xs focus:border-brand-500 focus:outline-none"
                      />
                      <input
                        aria-label={`Classes for ${slot.key || "slot"}`}
                        value={slot.value}
                        onChange={(e) =>
                          setSlot(index, { value: e.target.value })
                        }
                        placeholder="bg-white p-8..."
                        className="w-full min-w-0 rounded-lg border border-slate-200 px-2.5 py-2 font-mono text-xs focus:border-brand-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Remove slot"
                        onClick={() =>
                          set(
                            "styling",
                            form.styling.filter((_, i) => i !== index),
                          )
                        }
                        className="rounded-lg px-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                  <datalist id="style-slots">
                    {STYLE_SLOTS.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    set("styling", [...form.styling, { key: "", value: "" }])
                  }
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add slot
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Structural Blueprint Preview (Zero dummy personal info) */}
        <div className="lg:col-span-5">
          <div className="sticky top-0 space-y-4 rounded-xl border border-slate-200 bg-slate-50/90 p-5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Live Layout Blueprint
              </p>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
                {LAYOUT_LABELS[form.design.layout] || form.design.layout}
              </span>
            </div>

            <TemplateThumbnail
              template={livePreviewTemplate}
              heightClass="h-72"
            />

            <div className="space-y-2 rounded-lg border border-slate-200/80 bg-white p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Palette</span>
                <div className="flex items-center gap-1.5">
                  {[
                    form.design.headerBg,
                    form.design.accent,
                    form.design.surfaceTint,
                  ].map((hex, i) => (
                    <span
                      key={i}
                      title={hex}
                      className="h-4 w-4 rounded-full border border-slate-300"
                      style={{
                        backgroundColor: HEX_COLOR.test(hex) ? hex : "#CBD5E1",
                      }}
                    />
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Typography</span>
                <span className="font-semibold text-slate-800">
                  {form.design.fontHeading} / {form.design.fontBody}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Density · Skills</span>
                <span className="font-semibold capitalize text-slate-800">
                  {form.design.density} · {form.design.skillStyle}
                </span>
              </div>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default TemplateFormModal;
