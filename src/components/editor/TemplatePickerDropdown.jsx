import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Palette } from "lucide-react";
import { LAYOUT_LABELS, resolveTemplateDesign } from "../../utils/templates";
import { getTemplateStyles } from "../../utils/templateSamples";
import TemplateThumbnail from "../templates/TemplateThumbnail";

const LAYOUT_DISPLAY_OVERRIDE = {
  "china-sales-007": "Banner + Right Rail",
  "china-healthcare-009": "Dark Sidebar 2-Col",
  "china-academic-006": "Scholarly Serif",
  "china-legal-010": "Chambers Rail",
};

/**
 * Clearly labeled visual "CV Style" dropdown placed right next to Analyze CV.
 *
 * Shows a compact miniature layout swatch, style tag, layout name, and active
 * checkmark for every available template so users can visually pick their CV
 * style without losing any content.
 */
const TemplatePickerDropdown = ({
  options,
  activeTemplate,
  onSelect,
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const activeDesign = resolveTemplateDesign(activeTemplate);

  return (
    <div ref={rootRef} className="relative flex items-center gap-2">
      <span className="hidden text-xs font-semibold text-slate-500 sm:inline">
        Resume Style:
      </span>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Resume Style: ${activeTemplate?.name || "Select template"}`}
        className="inline-flex max-w-[215px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20"
      >
        <Palette className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full border border-slate-300"
          style={{ backgroundColor: activeDesign.accent }}
        />
        <span className="truncate">{activeTemplate?.name || "Select style"}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${
            open ? "rotate-180 text-brand-600" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Choose Resume Style"
          className="absolute left-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl sm:left-auto sm:right-0"
        >
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-3.5 py-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Choose Resume Style
            </span>
            <span className="text-[11px] font-medium text-slate-400">
              {options.length} layouts
            </span>
          </div>

          <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto p-1.5">
            {options.map((item) => {
              const design = resolveTemplateDesign(item);
              const { primaryStyle } = getTemplateStyles(item);
              const layoutLabel =
                LAYOUT_DISPLAY_OVERRIDE[item.id] ||
                LAYOUT_LABELS[design.layout] ||
                "A4 Layout";
              const isSelected = item.id === activeTemplate?.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onSelect(item.id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition ${
                    isSelected
                      ? "bg-brand-50/80 ring-1 ring-brand-200"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <TemplateThumbnail template={item} compact />

                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-xs font-bold ${
                        isSelected ? "text-brand-700" : "text-slate-900"
                      }`}
                    >
                      {item.name}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {primaryStyle} · {layoutLabel}
                    </p>
                  </div>

                  {isSelected ? (
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  ) : (
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full border border-slate-300"
                      style={{ backgroundColor: design.accent }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default TemplatePickerDropdown;
