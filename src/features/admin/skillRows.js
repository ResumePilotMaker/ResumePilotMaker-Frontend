
export const emptySkillRow = () => ({ skill_name: "", proficiency_level: "Medium" });

export const toSkillsPayload = (rows) =>
  rows
    .map((row) => ({ ...row, skill_name: row.skill_name.trim() }))
    .filter((row) => row.skill_name);

export const validateSkillRows = (rows, existing = []) => {
  const skills = toSkillsPayload(rows);
  if (skills.length === 0) return "Add at least one skill";
  const seen = new Set(existing.map((name) => name.toLowerCase()));
  for (const { skill_name: name } of skills) {
    const key = name.toLowerCase();
    if (seen.has(key)) return `"${name}" is listed more than once or already exists`;
    seen.add(key);
  }
  return "";
};
