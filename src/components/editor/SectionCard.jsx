import { memo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  GripVertical,
  Plus,
  Trash2,
} from "lucide-react";

/**
 * Accessible Clean Studio collapsible section card shared across all 9 editor sections.
 */
const SectionCard = memo(function SectionCard({
  title,
  icon,
  count,
  isOpen,
  onToggle,
  onAdd,
  addLabel = "Add",
  children,
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs transition">
      <div className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-slate-50/70">
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={onToggle}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left focus:outline-none"
        >
          <span
            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${
              isOpen
                ? "bg-brand-50 text-brand-600"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            {icon}
          </span>
          <span className="truncate text-sm font-bold text-slate-900">
            {title}
          </span>
          {typeof count === "number" && count > 0 && (
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-500">
              {count}
            </span>
          )}
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          {onAdd && (
            <button
              type="button"
              onClick={() => {
                if (!isOpen) onToggle();
                onAdd();
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 transition hover:bg-brand-100"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {addLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onToggle}
            aria-label={isOpen ? `Collapse ${title}` : `Expand ${title}`}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                isOpen ? "rotate-180 text-brand-600" : ""
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="space-y-3.5 border-t border-slate-100 p-4">{children}</div>
      )}
    </section>
  );
});

/**
 * Repeatable entry row with native drag-to-reorder + accessible arrow buttons.
 */
export const RepeatableRow = memo(function RepeatableRow({
  index,
  total,
  onRemove,
  onMove,
  children,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [dropEdge, setDropEdge] = useState(null);
  const canReorder = typeof onMove === "function" && total > 1;

  const handleDragStart = (e) => {
    e.dataTransfer.setData("text/plain", String(index));
    e.dataTransfer.effectAllowed = "move";
    setIsDragging(true);
  };

  const handleDragOver = (e) => {
    if (!canReorder) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    const { top, height } = e.currentTarget.getBoundingClientRect();
    setDropEdge(e.clientY < top + height / 2 ? "top" : "bottom");
  };

  const handleDrop = (e) => {
    if (!canReorder) return;
    e.preventDefault();
    const from = Number(e.dataTransfer.getData("text/plain"));
    setDropEdge(null);
    if (Number.isNaN(from) || from === index) return;

    const dropAfter = dropEdge === "bottom";
    let to = dropAfter ? index + 1 : index;
    if (from < to) to -= 1;
    onMove(from, to);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={() => setDropEdge(null)}
      onDrop={handleDrop}
      onDragEnd={() => {
        setIsDragging(false);
        setDropEdge(null);
      }}
      className={`rounded-lg border bg-slate-50/70 p-3.5 transition ${
        isDragging ? "border-brand-400 opacity-50" : "border-slate-200"
      } ${dropEdge === "top" ? "border-t-2 border-t-brand-500" : ""} ${
        dropEdge === "bottom" ? "border-b-2 border-b-brand-500" : ""
      }`}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div
          draggable={canReorder}
          onDragStart={canReorder ? handleDragStart : undefined}
          title={canReorder ? "Drag to reorder" : undefined}
          className={`inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 ${
            canReorder ? "cursor-grab hover:text-slate-600 active:cursor-grabbing" : ""
          }`}
        >
          {canReorder && <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>#{index + 1}</span>
        </div>

        <div className="flex items-center gap-0.5">
          {canReorder && (
            <>
              <button
                type="button"
                onClick={() => onMove(index, index - 1)}
                disabled={index === 0}
                aria-label="Move entry up"
                title="Move up"
                className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onMove(index, index + 1)}
                disabled={index === total - 1}
                aria-label="Move entry down"
                title="Move down"
                className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => onRemove(index)}
            aria-label="Remove entry"
            title="Remove"
            className="rounded-md p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="space-y-3">{children}</div>
    </div>
  );
});

export const EmptyHint = ({ children }) => (
  <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-3 py-4 text-center text-xs text-slate-400">
    {children}
  </p>
);

export default SectionCard;
