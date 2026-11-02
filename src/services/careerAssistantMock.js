export const mockJobs = [
  {
    id: "job-1",
    title: "Frontend Engineer",
    company: "Northstar Labs",
    location: "Dhaka · Hybrid",
    match: 92,
    skills: ["React", "TypeScript", "Testing"],
    posted: "2 days ago",
  },
  {
    id: "job-2",
    title: "Product Designer",
    company: "BrightWorks",
    location: "Remote · Bangladesh",
    match: 84,
    skills: ["Figma", "UX research", "Design systems"],
    posted: "4 days ago",
  },
  {
    id: "job-3",
    title: "Full-stack Developer",
    company: "Vertex Digital",
    location: "Dhaka · On-site",
    match: 78,
    skills: ["Node.js", "SQL", "Docker"],
    posted: "1 week ago",
  },
];

export const mockSkillGaps = [
  { skill: "TypeScript", priority: "High", progress: 35, reason: "Appears frequently in your target roles." },
  { skill: "Automated testing", priority: "Medium", progress: 55, reason: "A common requirement for production teams." },
  { skill: "System design", priority: "Medium", progress: 25, reason: "Helps you stand out at seniority level." },
];

export const mockCareerAnalysis = {
  score: 76,
  summary: "Your experience is a strong starting point for modern frontend roles.",
  strengths: ["React development", "Responsive UI", "Product-focused thinking"],
  nextSteps: ["Add measurable outcomes to two experience bullets", "Build one TypeScript project", "Highlight collaboration with engineers"],
};
