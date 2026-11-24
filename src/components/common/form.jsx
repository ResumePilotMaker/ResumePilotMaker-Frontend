import { useId, useState } from "react";
import { Eye, EyeOff, X } from "lucide-react";

/**
 * Clean Studio form primitives shared by Auth, Account, and Admin screens.
 * Every control is properly labelled, announces errors to screen readers
 * (`aria-invalid` + `aria-describedby`), and uses consistent visual tokens.
 */

const controlClass = (error) =>
  `w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition placeholder:text-slate-400 focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
    error
      ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
      : "border-slate-200 focus:border-brand-500 focus:ring-brand-500/15"
  }`;

export const FormField = ({
  label,
  labelRight,
  hint,
  error,
  required,
  children,
  className = "",
}) => {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      {(label || labelRight) && (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          {label ? (
            <label htmlFor={id} className="block text-xs font-semibold text-slate-700">
              {label}
              {required && <span className="ml-0.5 text-red-500">*</span>}
            </label>
          ) : (
            <span />
          )}
          {labelRight}
        </div>
      )}
      {children({
        id,
        "aria-invalid": Boolean(error) || undefined,
        "aria-describedby": describedBy,
      })}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
};

export const TextInput = ({
  label,
  labelRight,
  hint,
  error,
  required,
  className,
  ...props
}) => (
  <FormField
    label={label}
    labelRight={labelRight}
    hint={hint}
    error={error}
    required={required}
    className={className}
  >
    {(a11y) => (
      <input
        {...a11y}
        required={required}
        className={controlClass(error)}
        {...props}
      />
    )}
  </FormField>
);

export const TextArea = ({
  label,
  labelRight,
  hint,
  error,
  required,
  className,
  rows = 4,
  ...props
}) => (
  <FormField
    label={label}
    labelRight={labelRight}
    hint={hint}
    error={error}
    required={required}
    className={className}
  >
    {(a11y) => (
      <textarea
        {...a11y}
        rows={rows}
        required={required}
        className={controlClass(error)}
        {...props}
      />
    )}
  </FormField>
);

export const Select = ({
  label,
  labelRight,
  hint,
  error,
  required,
  className,
  options = [],
  placeholder,
  ...props
}) => (
  <FormField
    label={label}
    labelRight={labelRight}
    hint={hint}
    error={error}
    required={required}
    className={className}
  >
    {(a11y) => (
      <select
        {...a11y}
        required={required}
        className={controlClass(error)}
        {...props}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => {
          const value = typeof option === "string" ? option : option.value;
          const text = typeof option === "string" ? option : option.label;
          return (
            <option key={value} value={value}>
              {text}
            </option>
          );
        })}
      </select>
    )}
  </FormField>
);

/** Accessible on/off switch (role="switch"). */
export const Toggle = ({ checked, onChange, label, description, disabled }) => (
  <label className={`flex items-start gap-3 ${disabled ? "opacity-60" : "cursor-pointer"}`}>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 rounded-full transition focus:outline-none focus:ring-4 focus:ring-brand-500/15 ${
        checked ? "bg-brand-600" : "bg-slate-300"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition ${
          checked ? "left-5.5" : "left-0.5"
        }`}
      />
    </button>
    {(label || description) && (
      <span>
        {label && <span className="block text-sm font-semibold text-slate-700">{label}</span>}
        {description && <span className="block text-xs text-slate-500">{description}</span>}
      </span>
    )}
  </label>
);

const strengthOf = (password = "") => {
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.min(score, 4);
};

const STRENGTH = [
  { label: "Too weak", bar: "bg-red-500", text: "text-red-600" },
  { label: "Weak", bar: "bg-orange-500", text: "text-orange-600" },
  { label: "Fair", bar: "bg-amber-500", text: "text-amber-700" },
  { label: "Good", bar: "bg-brand-500", text: "text-brand-700" },
  { label: "Strong", bar: "bg-emerald-500", text: "text-emerald-700" },
];

/** Password input with show/hide toggle and an optional 4-bar strength meter. */
export const PasswordInput = ({
  label,
  labelRight,
  hint,
  error,
  required,
  className,
  showStrength,
  strengthHint,
  value,
  ...props
}) => {
  const [visible, setVisible] = useState(false);
  const strength = strengthOf(value);
  const meta = STRENGTH[strength];

  return (
    <FormField
      label={label}
      labelRight={labelRight}
      hint={hint}
      error={error}
      required={required}
      className={className}
    >
      {(a11y) => (
        <>
          <div className="relative">
            <input
              {...a11y}
              type={visible ? "text" : "password"}
              required={required}
              value={value}
              className={`${controlClass(error)} pr-10`}
              {...props}
            />
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              aria-label={visible ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition hover:text-slate-700"
            >
              {visible ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {showStrength && value && (
            <div className="mt-2" aria-live="polite">
              <div className="flex gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={`h-1 flex-1 rounded-full transition-colors ${
                      i < strength ? meta.bar : "bg-slate-200"
                    }`}
                  />
                ))}
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">
                  {strengthHint || "Use letters, numbers, and symbols"}
                </span>
                <span className={`font-semibold ${meta.text}`}>{meta.label}</span>
              </div>
            </div>
          )}
        </>
      )}
    </FormField>
  );
};

/**
 * Chip input for string lists (tags, required skills). Enter or comma adds,
 * Backspace on an empty box removes the last chip. `suggestions` feeds a
 * native datalist for autocomplete.
 */
export const ChipInput = ({
  label,
  hint,
  error,
  required,
  values = [],
  onChange,
  placeholder,
  suggestions = [],
  max = 30,
}) => {
  const [draft, setDraft] = useState("");
  const listId = useId();
  const add = (raw) => {
    const value = raw.trim();
    if (!value) return;
    if (values.some((v) => v.toLowerCase() === value.toLowerCase())) {
      setDraft("");
      return;
    }
    if (values.length >= max) return;
    onChange([...values, value]);
    setDraft("");
  };
  return (
    <FormField label={label} hint={hint} error={error} required={required}>
      {(a11y) => (
        <div
          className={`flex min-h-10.5 flex-wrap items-center gap-1.5 rounded-lg border bg-white px-2.5 py-2 focus-within:ring-4 ${
            error
              ? "border-red-400 focus-within:ring-red-500/15"
              : "border-slate-200 focus-within:border-brand-500 focus-within:ring-brand-500/15"
          }`}
        >
          {values.map((value) => (
            <span
              key={value}
              className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700"
            >
              {value}
              <button
                type="button"
                onClick={() => onChange(values.filter((v) => v !== value))}
                aria-label={`Remove ${value}`}
                className="text-brand-400 transition hover:text-brand-700"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
          <input
            {...a11y}
            list={suggestions.length ? listId : undefined}
            value={draft}
            onChange={(e) => {
              const next = e.target.value;
              if (next.endsWith(",")) add(next.slice(0, -1));
              else setDraft(next);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add(draft);
              } else if (e.key === "Backspace" && !draft && values.length) {
                onChange(values.slice(0, -1));
              }
            }}
            onBlur={() => add(draft)}
            placeholder={values.length ? "" : placeholder}
            className="min-w-32 flex-1 border-0 bg-transparent px-1 py-0.5 text-sm outline-none placeholder:text-slate-400"
          />
          {suggestions.length > 0 && (
            <datalist id={listId}>
              {suggestions.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          )}
        </div>
      )}
    </FormField>
  );
};
