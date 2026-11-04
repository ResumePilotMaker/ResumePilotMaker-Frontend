export const mockDomains = [
  "Software Engineering",
  "Data & Analytics",
  "DevOps & Cloud",
  "Product & Design",
  "Cybersecurity",
  "Finance",
];

export const mockJobs = [
  {
    id: "job-1",
    job_title: "Backend Python Engineer",
    title: "Backend Python Engineer",
    company_name: "TechNova Solutions",
    company: "TechNova Solutions",
    domain: "Software Engineering",
    description:
      "Design, build, and scale high-throughput backend services and RESTful APIs using Python, Django, and PostgreSQL.",
    location: "Dhaka · Hybrid",
    workMode: "Hybrid",
    source: "ResumePilot DB",
    match: 67,
    match_score: 66.67,
    required_skills: ["Python", "Django", "PostgreSQL"],
    skills: ["Python", "Django", "PostgreSQL"],
    matching_skills: ["Python", "Django"],
    missing_skills: ["PostgreSQL"],
    posted: "Apply by 2026-12-19",
  },
  {
    id: "job-2",
    job_title: "Frontend Engineer",
    title: "Frontend Engineer",
    company_name: "Northstar Labs",
    company: "Northstar Labs",
    domain: "Software Engineering",
    description:
      "Build responsive, accessible web applications using React, Next.js, TypeScript, and modern automated testing practices.",
    location: "Dhaka · Hybrid",
    workMode: "Hybrid",
    source: "ResumePilot DB",
    match: 60,
    match_score: 60,
    required_skills: ["React", "TypeScript", "Next.js", "Tailwind CSS", "Testing"],
    skills: ["React", "TypeScript", "Next.js", "Tailwind CSS", "Testing"],
    matching_skills: ["React", "Next.js", "Tailwind CSS"],
    missing_skills: ["TypeScript", "Testing"],
    posted: "Apply by 2026-12-04",
  },
  {
    id: "job-3",
    job_title: "Data Analyst & BI Engineer",
    title: "Data Analyst & BI Engineer",
    company_name: "InsightGrid Analytics",
    company: "InsightGrid Analytics",
    domain: "Data & Analytics",
    description:
      "Transform business datasets into executive dashboards and predictive insights using Python, SQL, Pandas, Power BI, and PostgreSQL.",
    location: "Remote · Remote",
    workMode: "Remote",
    source: "ResumePilot DB",
    match: 40,
    match_score: 40,
    required_skills: ["Python", "SQL", "Pandas", "Power BI", "PostgreSQL"],
    skills: ["Python", "SQL", "Pandas", "Power BI", "PostgreSQL"],
    matching_skills: ["Python", "SQL"],
    missing_skills: ["Pandas", "Power BI", "PostgreSQL"],
    posted: "Apply by 2026-12-14",
  },
];

export const mockSkillGaps = [
  {
    skill: "PostgreSQL",
    priority: "High",
    progress: 35,
    reason: "Missing for Backend Python Engineer (TechNova Solutions) and Data Analyst roles.",
  },
  {
    skill: "TypeScript",
    priority: "High",
    progress: 40,
    reason: "Appears frequently in Software Engineering job circulars.",
  },
  {
    skill: "Docker",
    priority: "Medium",
    progress: 50,
    reason: "Required across Full-Stack and DevOps & Cloud circulars.",
  },
];

export const mockCareerAnalysis = {
  score: 67,
  summary:
    "Upload your CV (PDF or DOCX) to extract your technical skills via our dictionary engine, rank matching job circulars by Set Theory intersection, and compute your exact skill gaps per role and domain.",
  strengths: ["Python", "Django", "React"],
  nextSteps: [
    "Learn PostgreSQL to reach 100% skill match for Backend Python Engineer roles",
    "Add TypeScript and automated testing to unlock senior Software Engineering circulars",
    "Tailor your resume keywords to match the required_skills of your target domain",
  ],
};
