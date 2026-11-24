import { useState } from "react";
import { Check, RotateCcw, Trash2 } from "lucide-react";
import { Badge } from "../../components/common/feedback";
import { Toggle } from "../../components/common/form";
import { Button } from "../../components/common/ui";
import { LEVEL_TONES, LEVEL_WEIGHTS, PROFICIENCY_LEVELS } from "./adminFormat";

const pick = (skill) => ({
  skill_name: skill.skill_name,
  proficiency_level: skill.proficiency_level,
  weight: String(skill.weight),
  is_core: Boolean(skill.is_core),
});

/**
 * One editable domain_skill row. Keeps its own draft and only sends changed
 * fields, plus supports deleting the benchmark skill cleanly.
 */
const DomainSkillRow = ({ skill, onSave, onDelete, saving }) => {
  const [draft, setDraft] = useState(() => pick(skill));
  const original = pick(skill);
  const changes = Object.fromEntries(
    Object.entries(draft).filter(([k, v]) => v !== original[k]),
  );
  const dirty = Object.keys(changes).length > 0;
  const weightValid = /^([1-9]|10)$/.test(draft.weight);
  const nameValid = draft.skill_name.trim().length > 0;

  const save = async () => {
    const body = { ...changes };
    if (body.skill_name !== undefined) body.skill_name = body.skill_name.trim();
    if (body.weight !== undefined) body.weight = Number(body.weight);
    await onSave(skill.id, body);
  };

  return (
    <tr className={dirty ? "bg-amber-50/40" : "hover:bg-slate-50/70"}>
      <td className="px-2 py-2.5 md:px-4">
        <input
          aria-label="Skill name"
          value={draft.skill_name}
          onChange={(e) =>
            setDraft((d) => ({ ...d, skill_name: e.target.value }))
          }
          className={`w-full min-w-20 rounded-lg border bg-transparent px-2 py-1.5 text-sm font-medium text-slate-800 focus:bg-white focus:outline-none ${
            nameValid
              ? "border-transparent hover:border-slate-200 focus:border-brand-500"
              : "border-red-400"
          }`}
        />
        <div className="mt-2 flex flex-wrap items-center gap-3 md:hidden">
          <select
            aria-label={`Proficiency for ${skill.skill_name}`}
            value={draft.proficiency_level}
            onChange={(e) => {
              const level = e.target.value;
              setDraft((d) => ({
                ...d,
                proficiency_level: level,
                weight: String(LEVEL_WEIGHTS[level]),
              }));
            }}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
          >
            {PROFICIENCY_LEVELS.map((level) => (
              <option key={level}>{level}</option>
            ))}
          </select>
          <Toggle
            checked={draft.is_core}
            onChange={(value) => setDraft((d) => ({ ...d, is_core: value }))}
            label="Core"
          />
        </div>
      </td>
      <td className="hidden px-2 py-2.5 md:table-cell md:px-4">
        <div className="flex items-center gap-2">
          <select
            aria-label={`Proficiency for ${skill.skill_name}`}
            value={draft.proficiency_level}
            onChange={(e) => {
              const level = e.target.value;
              setDraft((d) => ({
                ...d,
                proficiency_level: level,
                weight: String(LEVEL_WEIGHTS[level]),
              }));
            }}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium focus:border-brand-500 focus:outline-none"
          >
            {PROFICIENCY_LEVELS.map((level) => (
              <option key={level}>{level}</option>
            ))}
          </select>
          <Badge
            tone={LEVEL_TONES[draft.proficiency_level]}
            className="hidden xl:inline-flex"
          >
            {draft.proficiency_level}
          </Badge>
        </div>
      </td>
      <td className="hidden px-2 py-2.5 md:table-cell md:px-4">
        <input
          aria-label={`Weight for ${skill.skill_name}`}
          inputMode="numeric"
          value={draft.weight}
          onChange={(e) => setDraft((d) => ({ ...d, weight: e.target.value }))}
          className={`w-16 rounded-lg border px-2 py-1.5 text-xs tabular-nums focus:outline-none ${
            weightValid
              ? "border-slate-200 focus:border-brand-500"
              : "border-red-400"
          }`}
        />
      </td>
      <td className="hidden px-2 py-2.5 md:table-cell md:px-4">
        <Toggle
          checked={draft.is_core}
          onChange={(value) => setDraft((d) => ({ ...d, is_core: value }))}
          label={`${skill.skill_name} is core`}
        />
      </td>
      <td className="px-2 py-2.5 text-right md:px-4">
        <div className="inline-flex items-center justify-end gap-1">
          {dirty && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDraft(original)}
                aria-label={`Undo changes to ${skill.skill_name}`}
                disabled={saving}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              <Button
                size="sm"
                onClick={save}
                disabled={saving || !weightValid || !nameValid}
                aria-label={`Save ${skill.skill_name}`}
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Save</span>
              </Button>
            </>
          )}
          {onDelete && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(skill)}
              disabled={saving}
              aria-label={`Delete ${skill.skill_name}`}
              className="text-slate-400 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
};

export default DomainSkillRow;
