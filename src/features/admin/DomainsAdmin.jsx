import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, Layers, Pencil, Plus, Search, X } from "lucide-react";
import { adminApi } from "../../services/platform";
import { useApiQuery } from "../../hooks/useApiQuery";
import { useApiAction } from "../../hooks/useApiAction";
import { Button, Card, StatusMessage } from "../../components/common/ui";
import {
  Badge,
  EmptyState,
  PageHeader,
  SkeletonRows,
  Spinner,
} from "../../components/common/feedback";
import { TextInput } from "../../components/common/form";
import { ConfirmDialog, Modal } from "../../components/common/Modal";
import DomainSkillRow from "./DomainSkillRow";
import SkillRowsEditor from "./SkillRowsEditor";
import { emptySkillRow, toSkillsPayload, validateSkillRows } from "./skillRows";

/** Stacked High/Medium/Low bar for a domain summary. */
const LevelBar = ({ domain }) => {
  const total = domain.skill_count || 1;
  return (
    <div
      className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-slate-100"
      aria-hidden="true"
    >
      <span
        className="bg-rose-400"
        style={{ width: `${(domain.high_count / total) * 100}%` }}
      />
      <span
        className="bg-amber-400"
        style={{ width: `${(domain.medium_count / total) * 100}%` }}
      />
      <span
        className="bg-brand-400"
        style={{ width: `${(domain.low_count / total) * 100}%` }}
      />
    </div>
  );
};

const CreateDomainModal = ({
  open,
  onClose,
  onCreate,
  busy,
  existingNames,
}) => {
  const [name, setName] = useState("");
  const [rows, setRows] = useState([emptySkillRow(), emptySkillRow()]);
  const [errors, setErrors] = useState({});

  const submit = (event) => {
    event.preventDefault();
    const trimmed = name.trim();
    const found = {};
    if (!trimmed) found.name = "Domain name is required";
    else if (
      existingNames.some((n) => n.toLowerCase() === trimmed.toLowerCase())
    )
      found.name = "A domain with this name already exists";
    const skillsError = validateSkillRows(rows);
    if (skillsError) found.skills = skillsError;
    setErrors(found);
    if (!Object.keys(found).length)
      onCreate({ domain_name: trimmed, skills: toSkillsPayload(rows) });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={busy}
      title="New domain"
      description="Create a career domain with benchmark skills for resume analysis and gap detection."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="domain-form" disabled={busy}>
            {busy ? "Creating..." : "Create domain"}
          </Button>
        </>
      }
    >
      <form id="domain-form" onSubmit={submit} noValidate className="space-y-5">
        <TextInput
          label="Domain name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          placeholder="e.g. Aviation Engineering"
          maxLength={191}
          data-autofocus
        />
        <div>
          <p className="mb-1.5 text-xs font-semibold text-slate-700">Skills</p>
          <SkillRowsEditor rows={rows} onChange={setRows} error={errors.skills} />
        </div>
      </form>
    </Modal>
  );
};

const DomainDetail = ({ name, onChanged }) => {
  const detail = useApiQuery(
    useCallback(() => adminApi.getDomain(name), [name]),
    (d) => d,
  );
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState(name);
  const [addRows, setAddRows] = useState([emptySkillRow()]);
  const [addError, setAddError] = useState("");
  const [skillToDelete, setSkillToDelete] = useState(null);

  const skills = useMemo(() => detail.data?.skills ?? [], [detail.data]);

  const rename = useApiAction(
    useCallback((to) => adminApi.renameDomain(name, to), [name]),
    {
      success: (data) =>
        `Renamed to "${data.domain_name}" (skills and circulars updated)`,
      error: "Could not rename the domain",
      onSuccess: (data) => {
        setRenaming(false);
        onChanged(data.domain_name);
      },
    },
  );

  const updateSkill = useApiAction(
    useCallback((id, body) => adminApi.updateDomainSkill(id, body), []),
    {
      success: (data) => `Saved "${data.domain_skill.skill_name}"`,
      error: "Could not update the skill",
      onSuccess: () => {
        detail.reload();
        onChanged(name);
      },
    },
  );

  const deleteSkill = useApiAction(
    useCallback((skill) => adminApi.deleteDomainSkill(skill.id), []),
    {
      success: "Benchmark skill deleted",
      error: "Could not delete the skill",
      onSuccess: () => {
        setSkillToDelete(null);
        detail.reload();
        onChanged(name);
      },
    },
  );

  const addSkills = useApiAction(
    useCallback((list) => adminApi.addDomainSkills(name, list), [name]),
    {
      success: (data) => `Skills added — ${data.skills.length} total`,
      error: "Could not add the skills",
      onSuccess: () => {
        setAddRows([emptySkillRow()]);
        detail.reload();
        onChanged(name);
      },
    },
  );

  const submitAdd = (event) => {
    event.preventDefault();
    const message = validateSkillRows(
      addRows,
      skills.map((s) => s.skill_name),
    );
    setAddError(message);
    if (!message) addSkills.run(toSkillsPayload(addRows));
  };

  if (detail.errorMessage)
    return <StatusMessage>{detail.errorMessage}</StatusMessage>;

  return (
    <div className="space-y-5">
      <Card className="p-5">
        {renaming ? (
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (newName.trim() && newName.trim() !== name)
                rename.run(newName.trim());
            }}
          >
            <TextInput
              className="min-w-60 flex-1"
              label="Rename domain"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              autoFocus
              maxLength={191}
              hint="Moves every benchmark skill and job circular in this domain."
            />
            <Button
              type="submit"
              size="sm"
              disabled={
                rename.pending || !newName.trim() || newName.trim() === name
              }
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Save
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setRenaming(false);
                setNewName(name);
              }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel
            </Button>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Career Domain
              </p>
              <h2 className="font-display text-xl font-bold text-slate-900">
                {name}
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {["High", "Medium", "Low"].map((level) => (
                  <Badge
                    key={level}
                    tone={{ High: "red", Medium: "amber", Low: "blue" }[level]}
                  >
                    {skills.filter((s) => s.proficiency_level === level).length}{" "}
                    {level}
                  </Badge>
                ))}
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRenaming(true)}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Rename
            </Button>
          </div>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-bold text-slate-900">
            Benchmark Skills ({skills.length})
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Edit rows inline; Save appears automatically on changed rows.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm md:min-w-[600px]">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-3 font-semibold md:px-4">Skill</th>
                <th className="hidden px-3 py-3 font-semibold md:table-cell md:px-4">
                  Proficiency
                </th>
                <th className="hidden px-3 py-3 font-semibold md:table-cell md:px-4">
                  Weight
                </th>
                <th className="hidden px-3 py-3 font-semibold md:table-cell md:px-4">
                  Core
                </th>
                <th className="px-3 py-3 text-right font-semibold md:px-4">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {detail.loading && !detail.data && (
                <SkeletonRows rows={6} cols={5} />
              )}
              {skills.map((skill) => (
                <DomainSkillRow
                  key={`${skill.id}:${skill.updated_at}`}
                  skill={skill}
                  saving={updateSkill.pending || deleteSkill.pending}
                  onSave={async (id, body) => (await updateSkill.run(id, body)).ok}
                  onDelete={(target) => setSkillToDelete(target)}
                />
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="text-sm font-bold text-slate-900">Add Skills</h3>
        <p className="mb-4 mt-0.5 text-xs text-slate-500">
          New benchmark skills apply immediately to resume analysis and gap reports.
        </p>
        <form onSubmit={submitAdd} noValidate>
          <SkillRowsEditor
            rows={addRows}
            onChange={setAddRows}
            error={addError}
          />
          <div className="mt-4 flex justify-end">
            <Button type="submit" size="sm" disabled={addSkills.pending}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {addSkills.pending ? "Adding..." : "Add skills"}
            </Button>
          </div>
        </form>
      </Card>

      <ConfirmDialog
        open={Boolean(skillToDelete)}
        onClose={() => !deleteSkill.pending && setSkillToDelete(null)}
        onConfirm={() => deleteSkill.run(skillToDelete)}
        busy={deleteSkill.pending}
        title="Delete benchmark skill?"
        confirmLabel="Delete skill"
        danger
        message={
          <>
            Remove{" "}
            <strong className="font-semibold text-slate-900">
              {skillToDelete?.skill_name}
            </strong>{" "}
            from <strong className="font-semibold text-slate-900">{name}</strong>
            ?
            {skills.length <= 1 && (
              <span className="mt-2 block text-xs font-medium text-amber-700">
                Note: Each domain must keep at least one benchmark skill.
              </span>
            )}
          </>
        }
      />
    </div>
  );
};

const DomainsAdmin = () => {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const selected = params.get("domain");
  const creating = params.get("new") === "1";

  const list = useApiQuery(
    useCallback(() => adminApi.listDomains(), []),
    (d) => d.domains,
  );
  const domains = useMemo(() => list.data ?? [], [list.data]);
  const visible = domains.filter((d) =>
    d.domain_name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const select = (name) =>
    setParams(name ? { domain: name } : {}, { replace: false });

  const create = useApiAction(
    useCallback((payload) => adminApi.createDomain(payload), []),
    {
      success: (data) =>
        `Domain "${data.domain_name}" created with ${data.skills.length} skills`,
      error: "Could not create the domain",
      onSuccess: (data) => {
        list.reload();
        setParams({ domain: data.domain_name });
      },
    },
  );

  return (
    <>
      <PageHeader
        eyebrow="Career Data"
        title="Domains & skills"
        description="Benchmark skills per career domain powering resume detection and readiness reports."
        actions={
          <Button size="sm" onClick={() => setParams({ new: "1" })}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New domain
          </Button>
        }
      />

      {list.errorMessage && (
        <StatusMessage className="mb-4">{list.errorMessage}</StatusMessage>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[280px_minmax(0,1fr)]">
        <Card className="flex max-h-[75vh] min-w-0 flex-col overflow-hidden">
          <div className="border-b border-slate-100 p-3">
            <label className="relative block">
              <span className="sr-only">Search domains</span>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${domains.length} domains...`}
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-8 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear domain search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </label>
          </div>
          <ul className="flex-1 divide-y divide-slate-50 overflow-y-auto">
            {list.loading && !list.data && (
              <li className="p-4">
                <Spinner />
              </li>
            )}
            {visible.map((domain) => (
              <li key={domain.domain_name}>
                <button
                  type="button"
                  onClick={() => select(domain.domain_name)}
                  aria-current={
                    selected === domain.domain_name ? "true" : undefined
                  }
                  className={`w-full px-4 py-3 text-left transition ${
                    selected === domain.domain_name
                      ? "bg-brand-50"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`truncate text-sm font-semibold ${
                        selected === domain.domain_name
                          ? "text-brand-700"
                          : "text-slate-700"
                      }`}
                    >
                      {domain.domain_name}
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-slate-400">
                      {domain.skill_count}
                    </span>
                  </div>
                  <LevelBar domain={domain} />
                </button>
              </li>
            ))}
            {list.data && visible.length === 0 && (
              <li className="p-6 text-center text-xs text-slate-500">
                No domains match &ldquo;{search}&rdquo;
              </li>
            )}
          </ul>
        </Card>

        <div className="min-w-0">
          {selected ? (
            <DomainDetail
              key={selected}
              name={selected}
              onChanged={(nextName) => {
                list.reload();
                if (nextName !== selected)
                  setParams({ domain: nextName }, { replace: true });
              }}
            />
          ) : (
            <Card>
              <EmptyState
                icon={Layers}
                title="Select a domain"
                description="Choose a career domain on the left to review and edit its benchmark skills."
                action={
                  <Button size="sm" onClick={() => setParams({ new: "1" })}>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    New domain
                  </Button>
                }
              />
            </Card>
          )}
        </div>
      </div>

      {creating && (
        <CreateDomainModal
          open
          busy={create.pending}
          existingNames={domains.map((d) => d.domain_name)}
          onClose={() =>
            setParams(selected ? { domain: selected } : {}, { replace: true })
          }
          onCreate={(payload) => create.run(payload)}
        />
      )}
    </>
  );
};

export default DomainsAdmin;
