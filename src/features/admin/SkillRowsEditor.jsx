import { Plus, Trash2 } from "lucide-react";
import { Button } from "../../components/common/ui";
import { PROFICIENCY_LEVELS } from "./adminFormat";
import { emptySkillRow } from "./skillRows";

/** Editable list of { skill_name, proficiency_level } rows. */
const SkillRowsEditor = ({ rows, onChange, error }) => {
  const update = (index, patch) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  return (
    <div>
      <div className="space-y-2">
        {rows.map((row, index) => (
          <div
            key={index}
            className="grid grid-cols-[minmax(0,1fr)_minmax(0,7.5rem)_auto] gap-2"
          >
            <input
              aria-label={`Skill ${index + 1} name`}
              value={row.skill_name}
              onChange={(e) => update(index, { skill_name: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  onChange([...rows, emptySkillRow()]);
                }
              }}
              placeholder="e.g. Financial Modeling"
              maxLength={191}
              className="w-full min-w-0 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
            />
            <select
              aria-label={`Skill ${index + 1} proficiency`}
              value={row.proficiency_level}
              onChange={(e) =>
                update(index, { proficiency_level: e.target.value })
              }
              className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
            >
              {PROFICIENCY_LEVELS.map((level) => (
                <option key={level}>{level}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                onChange(
                  rows.length > 1
                    ? rows.filter((_, i) => i !== index)
                    : [emptySkillRow()],
                )
              }
              aria-label={`Remove skill ${index + 1}`}
              className="inline-flex items-center justify-center rounded-lg px-2.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-2"
        onClick={() => onChange([...rows, emptySkillRow()])}
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        Add another skill
      </Button>
      <p className="mt-1 text-xs text-slate-500">
        High = core requirement (weight 3), Medium = 2, Low = supporting (1).
      </p>
    </div>
  );
};

export default SkillRowsEditor;
