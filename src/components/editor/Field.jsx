import { memo, useCallback, useRef } from "react";
import { Bold, Eye, Italic, Link2, List, PenLine } from "lucide-react";
import Markdown from "./Markdown";

const baseClasses =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-2xs outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15";

const TOOLBAR = [
  { key: "bold", icon: Bold, title: "Bold (Ctrl+B)", prefix: "**", suffix: "**" },
  { key: "italic", icon: Italic, title: "Italic (Ctrl+I)", prefix: "_", suffix: "_" },
  { key: "list", icon: List, title: "Bullet list", linePrefix: "- " },
  { key: "link", icon: Link2, title: "Link", prefix: "[", suffix: "](url)" },
];

/**
 * Clean Studio labelled text input / markdown-capable textarea.
 *
 * Memoised so typing in one field never re-renders unrelated sections.
 */
const Field = memo(function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  rows,
  className = "",
  markdown = false,
  isPreview = false,
  onTogglePreview,
}) {
  const isTextarea = Boolean(rows);
  const showMarkdownUI = isTextarea && markdown;
  const textareaRef = useRef(null);

  const applyMark = useCallback(
    ({ prefix = "", suffix = "", linePrefix }) => {
      const el = textareaRef.current;
      if (!el) return;

      const { selectionStart: start, selectionEnd: end } = el;
      const text = value ?? "";
      const selected = text.slice(start, end);

      let replacement;
      let nextStart;
      let nextEnd;

      if (linePrefix) {
        const lineStart = text.lastIndexOf("\n", start - 1) + 1;
        const lineEndIdx = text.indexOf("\n", end);
        const lineEnd = lineEndIdx === -1 ? text.length : lineEndIdx;
        const block = text.slice(lineStart, lineEnd) || "";
        const alreadyMarked = block
          .split("\n")
          .every((line) => line.startsWith(linePrefix));

        replacement = block
          .split("\n")
          .map((line) =>
            alreadyMarked ? line.slice(linePrefix.length) : `${linePrefix}${line}`,
          )
          .join("\n");

        onChange(text.slice(0, lineStart) + replacement + text.slice(lineEnd));
        nextStart = lineStart;
        nextEnd = lineStart + replacement.length;
      } else {
        replacement = `${prefix}${selected}${suffix}`;
        onChange(text.slice(0, start) + replacement + text.slice(end));
        nextStart = selected ? start : start + prefix.length;
        nextEnd = selected ? start + replacement.length : nextStart;
      }

      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(nextStart, nextEnd);
      });
    },
    [onChange, value],
  );

  const handleKeyDown = useCallback(
    (e) => {
      if (!showMarkdownUI || !(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === "b") {
        e.preventDefault();
        applyMark({ prefix: "**", suffix: "**" });
      } else if (key === "i") {
        e.preventDefault();
        applyMark({ prefix: "_", suffix: "_" });
      }
    },
    [applyMark, showMarkdownUI],
  );

  return (
    <label className={`block ${className}`}>
      {(label || showMarkdownUI) && (
        <span className="mb-1.5 flex items-center justify-between gap-2">
          {label ? (
            <span className="block text-xs font-semibold text-slate-600">{label}</span>
          ) : (
            <span />
          )}

          {showMarkdownUI && (
            <span className="flex items-center gap-0.5">
              {!isPreview &&
                TOOLBAR.map(({ key, icon: Icon, title, ...mark }) => (
                  <button
                    key={key}
                    type="button"
                    title={title}
                    aria-label={title}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => applyMark(mark)}
                    className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ))}
              <button
                type="button"
                title={isPreview ? "Back to editing" : "Preview formatting"}
                aria-label={isPreview ? "Back to editing" : "Preview formatting"}
                onMouseDown={(e) => e.preventDefault()}
                onClick={onTogglePreview}
                className={`ml-1 inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                  isPreview
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                }`}
              >
                {isPreview ? (
                  <PenLine className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Eye className="h-3 w-3" aria-hidden="true" />
                )}
                {isPreview ? "Edit" : "Preview"}
              </button>
            </span>
          )}
        </span>
      )}

      {showMarkdownUI && isPreview ? (
        <div
          className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-slate-700"
          style={{ minHeight: `${(rows || 3) * 1.6 + 1}rem` }}
        >
          {value?.trim() ? (
            <Markdown>{value}</Markdown>
          ) : (
            <p className="text-xs text-slate-400">Nothing entered yet.</p>
          )}
        </div>
      ) : isTextarea ? (
        <textarea
          ref={textareaRef}
          rows={rows}
          value={value ?? ""}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          className={`${baseClasses} resize-y ${showMarkdownUI ? "font-mono text-[13px] leading-relaxed" : ""}`}
        />
      ) : (
        <input
          type={type}
          value={value ?? ""}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={baseClasses}
        />
      )}
    </label>
  );
});

export default Field;
