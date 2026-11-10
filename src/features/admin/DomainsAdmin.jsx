import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FaCheck, FaLayerGroup, FaPen, FaPlus, FaSearch, FaTimes } from "react-icons/fa";
import { adminApi } from "../../services/platform";
import { useApiQuery } from "../../hooks/useApiQuery";
import { useApiAction } from "../../hooks/useApiAction";
import { Button, Card, StatusMessage } from "../../components/common/ui";
import { Badge, EmptyState, PageHeader, SkeletonRows, Spinner } from "../../components/common/feedback";
import { TextInput } from "../../components/common/form";
import { Modal } from "../../components/common/Modal";
import DomainSkillRow from "./DomainSkillRow";
import SkillRowsEditor from "./SkillRowsEditor";
import { emptySkillRow, toSkillsPayload, validateSkillRows } from "./skillRows";

/** Stacked High/Medium/Low bar for a domain summary. */
const LevelBar = ({ domain }) => {
  const total = domain.skill_count || 1;
  return (
    <div className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
      <span className="bg-red-400" style={{ width: `${(domain.high_count / total) * 100}%` }} />
      <span className="bg-amber-400" style={{ width: `${(domain.medium_count / total) * 100}%` }} />
      <span className="bg-blue-400" style={{ width: `${(domain.low_count / total) * 100}%` }} />
    </div>
  );
};

const CreateDomainModal = ({ open, onClose, onCreate, busy, existingNames }) => {
  const [name, setName] = useState("");
  const [rows, setRows] = useState([emptySkillRow(), emptySkillRow()]);
  const [errors, setErrors] = useState({});
  const submit = (event) => {
    event.preventDefault();
    const trimmed = name.trim();
    const found = {};
    if (!trimmed) found.name = "Domain name is required";
    else if (existingNames.some((n) => n.toLowerCase() === trimmed.toLowerCase())) found.name = "A domain with this name already exists";
    const skillsError = validateSkillRows(rows);
    if (skillsError) found.skills = skillsError;
    setErrors(found);
    if (!Object.keys(found).length) onCreate({ domain_name: trimmed, skills: toSkillsPayload(rows) });
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={busy}
      title="New domain"
      description="A career domain with the skills used to benchmark CVs and compute skill gaps."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="domain-form" disabled={busy}>{busy ? "Creating…" : "Create domain"}</Button>
        </>
      }
    >
      <form id="domain-form" onSubmit={submit} noValidate className="space-y-5">
        <TextInput label="Domain name" required value={name} onChange={(e) => setName(e.target.value)} error={errors.name} placeholder="e.g. Aviation Engineering" maxLength={191} data-autofocus />
        <div>
          <p className="mb-1.5 text-sm font-semibold text-slate-700">Skills</p>
          <SkillRowsEditor rows={rows} onChange={setRows} error={errors.skills} />
        </div>
      </form>
    </Modal>
  );
};

const DomainDetail = ({ name, onRenamed }) => {
  const detail = useApiQuery(useCallback(() => adminApi.getDomain(name), [name]), (d) => d);
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState(name);
  const [addRows, setAddRows] = useState([emptySkillRow()]);
  const [addError, setAddError] = useState("");

  const skills = useMemo(() => detail.data?.skills ?? [], [detail.data]);

  const rename = useApiAction(useCallback((to) => adminApi.renameDomain(name, to), [name]), {
    success: (data) => `Renamed to "${data.domain_name}" (skills and job circulars updated)`,
    error: "Could not rename the domain",
    onSuccess: (data) => {
      setRenaming(false);
      onRenamed(data.domain_name);
    },
  });

  const updateSkill = useApiAction(useCallback((id, body) => adminApi.updateDomainSkill(id, body), []), {
    success: (data) => `Saved "${data.domain_skill.skill_name}"`,
    error: "Could not update the skill",
    onSuccess: () => detail.reload(),
  });

  const addSkills = useApiAction(useCallback((list) => adminApi.addDomainSkills(name, list), [name]), {
    success: (data) => `Skills added — ${data.skills.length} in total`,
    error: "Could not add the skills",
    onSuccess: () => {
      setAddRows([emptySkillRow()]);
      detail.reload();
      onRenamed(name);
    },
  });

  const submitAdd = (event) => {
    event.preventDefault();
    const message = validateSkillRows(addRows, skills.map((s) => s.skill_name));
    setAddError(message);
    if (!message) addSkills.run(toSkillsPayload(addRows));
  };

  if (detail.errorMessage) return <StatusMessage>{detail.errorMessage}</StatusMessage>;

  return (
    <div className="space-y-6">
      <Card className="p-5">
        {renaming ? (
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (newName.trim() && newName.trim() !== name) rename.run(newName.trim());
            }}
          >
            <TextInput className="min-w-64 flex-1" label="Rename domain" value={newName} onChange={(e) => setNewName(e.target.value)} autoFocus maxLength={191} hint="Every skill row and job circular in this domain is moved to the new name." />
            <Button type="submit" disabled={rename.pending || !newName.trim() || newName.trim() === name}><FaCheck /> Save</Button>
            <Button variant="secondary" onClick={() => { setRenaming(false); setNewName(name); }}><FaTimes /> Cancel</Button>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Domain</p>
              <h2 className="text-xl font-black text-slate-900">{name}</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {["High", "Medium", "Low"].map((level) => (
                  <Badge key={level} tone={{ High: "red", Medium: "amber", Low: "blue" }[level]}>
                    {skills.filter((s) => s.proficiency_level === level).length} {level}
                  </Badge>
                ))}
              </div>
            </div>
            <Button variant="secondary" onClick={() => setRenaming(true)}><FaPen /> Rename</Button>
          </div>
        )}
      </Card>

      <Card>
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="font-bold text-slate-900">Benchmark skills</h3>
          <p className="text-xs text-slate-500">Edit inline: a Save button appears on changed rows.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm md:min-w-[640px]">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-3 md:px-4 font-semibold">Skill</th>
                <th className="hidden md:table-cell px-3 py-3 md:px-4 font-semibold">Proficiency</th>
                <th className="hidden md:table-cell px-3 py-3 md:px-4 font-semibold">Weight</th>
                <th className="hidden md:table-cell px-3 py-3 md:px-4 font-semibold">Core</th>
                <th className="px-3 py-3 md:px-4"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {detail.loading && !detail.data && <SkeletonRows rows={6} cols={5} />}
              {skills.map((skill) => (
                <DomainSkillRow
                  key={`${skill.id}:${skill.updated_at}`}
                  skill={skill}
                  saving={updateSkill.pending}
                  onSave={async (id, body) => (await updateSkill.run(id, body)).ok}
                />
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="font-bold text-slate-900">Add skills</h3>
        <p className="mb-4 text-xs text-slate-500">New skills are used immediately by CV analysis and skill-gap reports for this domain.</p>
        <form onSubmit={submitAdd} noValidate>
          <SkillRowsEditor rows={addRows} onChange={setAddRows} error={addError} />
          <div className="mt-4 flex justify-end">
            <Button type="submit" disabled={addSkills.pending}><FaPlus /> {addSkills.pending ? "Adding…" : "Add skills"}</Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

const DomainsAdmin = () => {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const selected = params.get("domain");
  const creating = params.get("new") === "1";

  const list = useApiQuery(useCallback(() => adminApi.listDomains(), []), (d) => d.domains);
  const domains = useMemo(() => list.data ?? [], [list.data]);
  const visible = domains.filter((d) => d.domain_name.toLowerCase().includes(search.trim().toLowerCase()));

  const select = (name) => setParams(name ? { domain: name } : {}, { replace: false });

  const create = useApiAction(useCallback((payload) => adminApi.createDomain(payload), []), {
    success: (data) => `Domain "${data.domain_name}" created with ${data.skills.length} skills`,
    error: "Could not create the domain",
    onSuccess: (data) => {
      list.reload();
      setParams({ domain: data.domain_name });
    },
  });

  return (
    <>
      <PageHeader
        eyebrow="Career data"
        title="Domains & skills"
        description="Benchmark skills per career domain. They drive CV domain detection, readiness scores and skill-gap reports."
        actions={<Button onClick={() => setParams({ new: "1" })}><FaPlus /> New domain</Button>}
      />
      {list.errorMessage && <StatusMessage className="mb-4">{list.errorMessage}</StatusMessage>}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[300px_minmax(0,1fr)]">
        <Card className="flex max-h-[75vh] flex-col overflow-hidden">
          <div className="border-b border-slate-100 p-3">
            <label className="relative block">
              <span className="sr-only">Search domains</span>
              <FaSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Search ${domains.length} domains`} className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100" />
            </label>
          </div>
          <ul className="flex-1 divide-y divide-slate-50 overflow-y-auto">
            {list.loading && !list.data && <li className="p-4"><Spinner /></li>}
            {visible.map((domain) => (
              <li key={domain.domain_name}>
                <button
                  type="button"
                  onClick={() => select(domain.domain_name)}
                  aria-current={selected === domain.domain_name ? "true" : undefined}
                  className={`w-full px-4 py-3 text-left transition ${selected === domain.domain_name ? "bg-blue-50" : "hover:bg-slate-50"}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`truncate text-sm font-semibold ${selected === domain.domain_name ? "text-blue-700" : "text-slate-700"}`}>{domain.domain_name}</span>
                    <span className="shrink-0 text-xs tabular-nums text-slate-400">{domain.skill_count}</span>
                  </div>
                  <LevelBar domain={domain} />
                </button>
              </li>
            ))}
            {list.data && visible.length === 0 && <li className="p-6 text-center text-sm text-slate-500">No domains match "{search}"</li>}
          </ul>
        </Card>

        <div className="min-w-0">
          {selected ? (
            <DomainDetail key={selected} name={selected} onRenamed={(name) => { list.reload(); if (name !== selected) setParams({ domain: name }, { replace: true }); }} />
          ) : (
            <Card>
              <EmptyState
                icon={FaLayerGroup}
                title="Select a domain"
                description="Pick a domain on the left to review and edit its benchmark skills, or create a new one."
                action={<Button onClick={() => setParams({ new: "1" })}><FaPlus /> New domain</Button>}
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
          onClose={() => setParams(selected ? { domain: selected } : {}, { replace: true })}
          onCreate={(payload) => create.run(payload)}
        />
      )}
    </>
  );
};

export default DomainsAdmin;
