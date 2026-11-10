import { useEffect, useState } from "react";
import {
  FaArrowRight,
  FaBriefcase,
  FaCheckCircle,
  FaCloudUploadAlt,
  FaExclamationTriangle,
  FaFileAlt,
  FaFilter,
  FaLayerGroup,
  FaLightbulb,
  FaSearch,
  FaShieldAlt,
  FaSpinner,
  FaStar,
} from "react-icons/fa";
import { Button, Card, StatusMessage } from "./common/ui";
import { useResume } from "../contex/resumeContext";
import { careerApi } from "../services/platform";
import {
  mockCareerAnalysis,
  mockDomains,
  mockJobs,
  mockSkillGaps,
} from "../services/careerAssistantMock";

const CareerAssistant = () => {
  const [activeTab, setActiveTab] = useState("jobs");
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState("All");
  const [domains, setDomains] = useState(mockDomains);
  const [location, setLocation] = useState("All");
  const [mode, setMode] = useState("All");
  const [skill, setSkill] = useState("");
  const [uploadedFile, setUploadedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [extractedSkills, setExtractedSkills] = useState([]);
  const [jobs, setJobs] = useState(mockJobs);
  const [requestError, setRequestError] = useState("");
  const { resumes } = useResume();

  const detectedDomain =
    analysis?.detected_domain || analysis?.detectedDomain || "";

  const effectiveDomain =
    domain !== "All" ? domain : detectedDomain || "All";

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const response = await careerApi.getJobs({
          q: query,
          domain: effectiveDomain,
          location,
          mode,
          skill,
          ...(extractedSkills.length > 0
            ? { skills: extractedSkills.join(",") }
            : {}),
        });
        if (active) {
          setJobs(response.data.jobs || []);
          if (
            Array.isArray(response.data.domains) &&
            response.data.domains.length > 0
          ) {
            setDomains(response.data.domains);
          }
          setRequestError("");
        }
      } catch (error) {
        if (active) {
          setJobs(mockJobs);
          setRequestError(
            error.response?.data?.message ||
              error.message ||
              "Career service is unavailable. Showing preview data.",
          );
        }
      }
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [effectiveDomain, extractedSkills, location, mode, query, skill]);

  const executeAnalysis = async (fileToAnalyze, targetDomain) => {
    setIsAnalyzing(true);
    try {
      const response = fileToAnalyze
        ? await careerApi.analyseFile(fileToAnalyze, targetDomain)
        : await careerApi.analyseResume(resumes[0] || {}, targetDomain);

      const nextAnalysis = response.data.analysis || null;
      const skillsFromCv =
        response.data.extracted_skills ||
        nextAnalysis?.extracted_skills ||
        nextAnalysis?.extractedSkills ||
        [];
      const matchedJobs =
        response.data.jobs ||
        nextAnalysis?.matched_jobs ||
        nextAnalysis?.matchedJobs ||
        [];

      setAnalysis(nextAnalysis);
      setExtractedSkills(skillsFromCv);
      setJobs(matchedJobs);
      setRequestError("");
    } catch (error) {
      setRequestError(
        error.response?.data?.message ||
          error.message ||
          "Resume analysis is unavailable.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFile = (file) => {
    if (!file) return;
    setUploadedFile(file);
    setAnalysis(null);
    setExtractedSkills([]);
    setDomain("All");
    setRequestError("");
    // Automatically analyze the newly dropped/selected CV in auto-detect mode
    executeAnalysis(file, "All");
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const removeUploadedFile = () => {
    setUploadedFile(null);
    setAnalysis(null);
    setExtractedSkills([]);
    setDomain("All");
  };

  const runAnalysis = async () => {
    await executeAnalysis(uploadedFile, domain);
  };

  const activeDomainLabel =
    domain !== "All" ? domain : detectedDomain || "All Domains";

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
          Career workspace
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
          Turn your resume into your next opportunity
        </h1>
        <p className="mt-3 text-slate-500">
          Drop your CV to extract skills using our deterministic keyword engine,
          match against live job circulars by domain, and uncover exact skill gaps.
        </p>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        {requestError && (
          <StatusMessage tone="warning" className="lg:col-span-2">
            {requestError}
          </StatusMessage>
        )}

        <Card className="p-6">
          <div className="flex items-start gap-4">
            <span className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <FaCloudUploadAlt />
            </span>
            <div>
              <h2 className="font-bold text-slate-900">Analyze your CV</h2>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                Upload a PDF or DOCX to extract skills, rank job circulars, and
                compute your skill gaps for your domain.
              </p>
            </div>
          </div>

          <div className="mt-5">
            <label className="text-xs font-semibold text-slate-600">
              <span className="mb-1.5 flex items-center gap-1.5">
                <FaLayerGroup className="text-blue-600" /> Target Domain
              </span>
              <select
                value={domain}
                onChange={(event) => {
                  const nextDomain = event.target.value;
                  setDomain(nextDomain);
                  if (uploadedFile || analysis) {
                    executeAnalysis(uploadedFile, nextDomain);
                  }
                }}
                aria-label="Target domain"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-700 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              >
                <option value="All">All Domains (Auto-detect from CV)</option>
                {domains.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label
            htmlFor="resume-upload"
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`mt-5 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-5 py-8 text-center transition ${
              isDragging
                ? "border-blue-500 bg-blue-50"
                : "border-slate-200 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/50"
            }`}
          >
            <FaFileAlt className="text-2xl text-slate-400" />
            <span className="mt-3 text-sm font-semibold text-slate-700">
              {uploadedFile ? uploadedFile.name : "Drop your CV here or browse"}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              PDF or DOCX · up to 10 MB
            </span>
            <input
              id="resume-upload"
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                handleFile(file);
              }}
            />
          </label>

          {uploadedFile && (
            <div className="mt-4 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              <span className="flex items-center gap-2">
                <FaCheckCircle /> {isAnalyzing ? "Analyzing CV..." : "CV loaded"}
              </span>
              <button
                type="button"
                className="font-semibold hover:underline"
                onClick={removeUploadedFile}
              >
                Remove
              </button>
            </div>
          )}

          <Button
            className="mt-5 w-full"
            disabled={(!uploadedFile && resumes.length === 0) || isAnalyzing}
            onClick={runAnalysis}
          >
            {isAnalyzing ? (
              <>
                <FaSpinner className="animate-spin" /> Analyzing CV...
              </>
            ) : (
              <>
                {uploadedFile
                  ? "Re-analyze uploaded CV"
                  : resumes.length > 0
                    ? "Analyze saved resume"
                    : "Analyze resume"}{" "}
                <FaArrowRight />
              </>
            )}
          </Button>

          {analysis && (
            <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/50 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-blue-700">
                <span>Detected Domain</span>
                <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-blue-800">
                  {detectedDomain || "Not detected"}
                </span>
              </div>
              {detectedDomain && analysis?.domain_confidence?.level && (
                <p className="mt-1 text-right text-[11px] text-blue-600">
                  {analysis.domain_confidence.level} confidence
                </p>
              )}
              {!detectedDomain && (
                <p className="mt-2 text-xs text-amber-700">
                  Not enough evidence in this CV to identify a domain. Pick a Target
                  Domain above to see your skill gaps.
                </p>
              )}
              {domain !== "All" && domain !== detectedDomain && (
                <div className="mt-2 flex items-center justify-between text-xs font-semibold text-indigo-700">
                  <span>Filtered Domain</span>
                  <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-indigo-800">
                    {domain}
                  </span>
                </div>
              )}
              <p className="mt-3 text-xs font-semibold text-slate-700">
                Extracted CV Skills ({extractedSkills.length}):
              </p>
              {extractedSkills.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {extractedSkills.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800"
                    >
                      <FaCheckCircle className="text-[10px]" /> {item}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-xs text-slate-500">
                  No dictionary skills matched in the uploaded document.
                </p>
              )}
              {(analysis?.inferred_skills || []).length > 0 && (
                <p className="mt-2 text-[11px] text-slate-500">
                  Implied by your skills: {analysis.inferred_skills.join(", ")}
                </p>
              )}
            </div>
          )}

          <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-slate-400">
            <FaShieldAlt /> Deterministic non-AI keyword & Set Theory engine.
          </p>
        </Card>

        <Card className="overflow-hidden">
          <div
            className="flex border-b border-slate-100 p-2"
            role="tablist"
            aria-label="Career assistant sections"
          >
            {[
              { id: "jobs", label: `Job matches (${jobs.length})`, icon: FaBriefcase },
              { id: "gaps", label: "Skill gaps", icon: FaLightbulb },
            ].map(({ id, label, icon: Icon }) => (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === id}
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold transition ${
                  activeTab === id
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                <Icon /> {label}
              </button>
            ))}
          </div>

          {activeTab === "jobs" ? (
            <div className="p-5">
              <div className="relative">
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search role, company, domain or skill"
                  aria-label="Search jobs"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 pl-9 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-4">
                <label className="text-xs font-semibold text-slate-500">
                  <span className="mb-1 flex items-center gap-1">
                    <FaLayerGroup /> Domain
                  </span>
                  <select
                    value={domain}
                    onChange={(event) => {
                      const nextDomain = event.target.value;
                      setDomain(nextDomain);
                      if (uploadedFile || analysis) {
                        executeAnalysis(uploadedFile, nextDomain);
                      }
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm font-normal text-slate-700 outline-none focus:border-blue-500"
                  >
                    <option value="All">
                      {detectedDomain ? `Auto (${detectedDomain})` : "All"}
                    </option>
                    {domains.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-xs font-semibold text-slate-500">
                  <span className="mb-1 flex items-center gap-1">
                    <FaFilter /> Location
                  </span>
                  <select
                    value={location}
                    onChange={(event) => setLocation(event.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm font-normal text-slate-700 outline-none focus:border-blue-500"
                  >
                    <option>All</option>
                    <option>Dhaka</option>
                    <option>Remote</option>
                  </select>
                </label>

                <label className="text-xs font-semibold text-slate-500">
                  <span className="mb-1 block">Work mode</span>
                  <select
                    value={mode}
                    onChange={(event) => setMode(event.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm font-normal text-slate-700 outline-none focus:border-blue-500"
                  >
                    <option>All</option>
                    <option>Remote</option>
                    <option>Hybrid</option>
                    <option>On-site</option>
                  </select>
                </label>

                <label className="text-xs font-semibold text-slate-500">
                  <span className="mb-1 block">Skill</span>
                  <input
                    value={skill}
                    onChange={(event) => setSkill(event.target.value)}
                    placeholder="Python, React..."
                    className="w-full rounded-lg border border-slate-200 px-2 py-2 text-sm font-normal text-slate-700 outline-none focus:border-blue-500"
                  />
                </label>
              </div>

              <div className="mt-4 space-y-3">
                {jobs.map((job) => {
                  const requiredSkills = job.required_skills || job.skills || [];
                  const matchingSkills = job.matching_skills || job.matchingSkills || [];
                  const missingSkills =
                    job.missing_skills || job.missingSkills || job.skill_gap || [];
                  const matchingSet = new Set(
                    matchingSkills.map((item) => item.toLowerCase()),
                  );
                  const displayScore =
                    typeof job.match_score === "number"
                      ? Math.round(job.match_score)
                      : (job.match ?? 0);

                  return (
                    <article
                      key={job.id}
                      className="rounded-xl border border-slate-100 p-4 transition hover:border-blue-200 hover:bg-blue-50/30"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-slate-900">
                              {job.job_title || job.title}
                            </h3>
                            {job.domain && (
                              <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                                {job.domain}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs font-medium text-slate-600">
                            {job.company_name || job.company} · {job.location}
                          </p>
                          {job.description && (
                            <p className="mt-1.5 text-xs leading-5 text-slate-500">
                              {job.description}
                            </p>
                          )}
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
                            displayScore >= 60
                              ? "bg-emerald-50 text-emerald-700"
                              : displayScore > 0
                                ? "bg-amber-50 text-amber-700"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {displayScore}% match
                        </span>
                      </div>

                      <div className="mt-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Required Skills
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {requiredSkills.map((reqSkill) => {
                            const isMatched = matchingSet.has(reqSkill.toLowerCase());
                            return (
                              <span
                                key={reqSkill}
                                className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium ${
                                  isMatched
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {isMatched && <FaCheckCircle className="text-[10px]" />}
                                {reqSkill}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      {extractedSkills.length > 0 && (
                        <div className="mt-3 rounded-lg border border-rose-100 bg-rose-50/60 px-3 py-2">
                          {missingSkills.length > 0 ? (
                            <div className="flex flex-wrap items-center gap-1.5 text-xs">
                              <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                                <FaExclamationTriangle className="text-[11px]" /> Skill Gap (Missing):
                              </span>
                              {missingSkills.map((missing) => (
                                <span
                                  key={missing}
                                  className="rounded bg-white px-2 py-0.5 font-semibold text-rose-700 shadow-2xs"
                                >
                                  {missing}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                              <FaCheckCircle /> 100% Skill Match — No skill gaps for this role!
                            </p>
                          )}
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                        <span>{job.source || "ResumePilot DB"} · {job.workMode || job.work_mode}</span>
                        <span>{job.posted}</span>
                      </div>
                    </article>
                  );
                })}
                {jobs.length === 0 && (
                  <p className="py-8 text-center text-sm text-slate-500">
                    No active job circulars matched your filters.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="p-5">
              {analysis ? (
                <StatusMessage tone="success">
                  <span className="flex items-center gap-2">
                    <FaCheckCircle /> Skill gap analysis complete for{" "}
                    <strong>{activeDomainLabel}</strong>.
                  </span>
                </StatusMessage>
              ) : (
                <StatusMessage tone="info">
                  Upload a CV on the left to compute exact Set Theory skill gaps (
                  <code>Job Required Skills - Candidate Skills</code>) for your domain.
                </StatusMessage>
              )}

              {(analysis?.domain_skill_analysis || analysis?.domainSkillAnalysis) && (
                <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                      domain_skill Proficiency Matrix ({activeDomainLabel})
                    </h3>
                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                      {(analysis.domain_skill_analysis || analysis.domainSkillAnalysis)
                        .domain_readiness_score ?? 0}
                      % Domain Readiness
                    </span>
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {["High", "Medium", "Low"].map((level) => {
                      const bucket =
                        (analysis.domain_skill_analysis || analysis.domainSkillAnalysis)
                          .proficiency_breakdown?.[level] || {
                          total: 0,
                          matched: 0,
                          missing: 0,
                        };
                      const badgeTone =
                        level === "High"
                          ? "border-rose-200 bg-rose-50/60 text-rose-800"
                          : level === "Medium"
                            ? "border-amber-200 bg-amber-50/60 text-amber-800"
                            : "border-blue-200 bg-blue-50/60 text-blue-800";
                      return (
                        <div
                          key={level}
                          className={`rounded-lg border p-2.5 text-xs ${badgeTone}`}
                        >
                          <div className="flex items-center justify-between font-bold">
                            <span>{level} Proficiency</span>
                            <span>
                              {bucket.matched}/{bucket.total}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] opacity-80">
                            {bucket.missing === 0
                              ? "All required skills matched"
                              : `${bucket.missing} skill${bucket.missing === 1 ? "" : "s"} missing`}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-5">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Domain Priority Skill Gaps ({activeDomainLabel})
                </h3>
                <div className="mt-3 space-y-4">
                  {(analysis?.skillGaps || mockSkillGaps).map((gap) => {
                    const level = gap.proficiency_level || gap.priority || "Medium";
                    const levelClass =
                      level === "High"
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : level === "Medium"
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-blue-50 text-blue-700 border-blue-200";
                    return (
                      <div key={gap.skill} className="rounded-xl border border-slate-100 p-3.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold text-slate-800">{gap.skill}</span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${levelClass}`}
                          >
                            {level} proficiency
                          </span>
                        </div>
                        <div className="mt-2 h-2 rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-blue-500"
                            style={{ width: `${gap.progress}%` }}
                          />
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500">{gap.reason}</p>
                      </div>
                    );
                  })}
                  {analysis && !analysis.selected_domain && (
                    <p className="text-xs text-slate-500">
                      Select a target domain to compute skill gaps for this CV.
                    </p>
                  )}
                  {analysis && analysis.selected_domain && (analysis.skillGaps || []).length === 0 && (
                    <p className="py-4 text-sm text-emerald-700">
                      Your CV covers all required skills for the active circulars in this domain!
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Per-Job Skill Gap Breakdown
                </h3>
                <div className="mt-3 space-y-3">
                  {jobs.slice(0, 5).map((job) => {
                    const missing =
                      job.missing_skills || job.missingSkills || job.skill_gap || [];
                    const matched = job.matching_skills || job.matchingSkills || [];
                    return (
                      <div
                        key={job.id}
                        className="rounded-lg border border-slate-100 bg-slate-50/70 p-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-slate-800">
                            {job.job_title || job.title} ·{" "}
                            <span className="font-normal text-slate-500">
                              {job.company_name || job.company}
                            </span>
                          </span>
                          <span className="text-xs font-bold text-blue-700">
                            {Math.round(job.match_score ?? job.match ?? 0)}% match
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">
                          <strong>Matching:</strong>{" "}
                          {matched.length > 0 ? matched.join(", ") : "None"}
                        </p>
                        <p className="mt-1 text-xs text-rose-600">
                          <strong>Missing Skill Gap:</strong>{" "}
                          {missing.length > 0 ? missing.join(", ") : "None (Full match)"}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-6 bg-linear-to-br from-slate-900 to-blue-950 p-6 text-white">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-blue-200">Resume snapshot</p>
            <h2 className="mt-1 text-2xl font-black">
              {analysis ? analysis.score : mockCareerAnalysis.score}/100 career readiness
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              {analysis?.summary || mockCareerAnalysis.summary}
            </p>
          </div>
          <div className="flex items-center gap-2 text-amber-300">
            <FaStar />{" "}
            <span className="text-sm font-semibold text-white">
              {analysis ? "Live CV analysis" : "Preview insight"}
            </span>
          </div>
        </div>
        <div className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
          {(analysis?.nextSteps || mockCareerAnalysis.nextSteps).map((step) => (
            <div key={step} className="rounded-lg bg-white/10 p-3 text-slate-200">
              {step}
            </div>
          ))}
        </div>
      </Card>
    </main>
  );
};

export default CareerAssistant;
