import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Clock,
  FileText,
  History,
  Layers,
  Lightbulb,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Radar,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { Button, Card, StatusMessage } from "./common/ui";
import { useResume } from "../contex/resumeContext";
import { careerApi } from "../services/platform";
import { normalizeResume, parseSkills } from "../utils/resume";

const MAX_SKILLS_QUERY_CHARS = 480;

const cleanText = (value) =>
  String(value || "")
    .replace(/\s*\(domain_skill\)/gi, "")
    .trim();

const formatShortDate = (value) => {
  if (!value) return "Recently";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const formatFileSize = (bytes) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const joinSkillsForQuery = (skills) => {
  const result = [];
  let length = 0;
  for (const raw of skills || []) {
    const item = String(raw || "").trim();
    if (!item) continue;
    const addition = result.length > 0 ? item.length + 1 : item.length;
    if (length + addition > MAX_SKILLS_QUERY_CHARS) break;
    result.push(item);
    length += addition;
  }
  return result.join(",");
};

const normalizeGapItem = (gap) => {
  if (typeof gap === "string") {
    return { skill: gap, level: "Medium", reason: "" };
  }
  return {
    skill: gap?.skill || gap?.name || "",
    level: gap?.proficiency_level || gap?.priority || "Medium",
    reason: cleanText(gap?.reason || ""),
  };
};

const priorityBadgeClass = (level) => {
  const key = String(level || "").toLowerCase();
  if (key === "high") return "border-rose-200 bg-rose-50 text-rose-700";
  if (key === "medium") return "border-amber-200 bg-amber-50 text-amber-800";
  return "border-slate-200 bg-slate-50 text-slate-700";
};

const matchScoreBadgeClass = (score) => {
  if (score >= 70) return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (score >= 40) return "border-amber-200 bg-amber-50 text-amber-800";
  return "border-slate-200 bg-slate-100 text-slate-600";
};

const buildFileSourceKey = (file) =>
  file ? `file:${file.name}:${file.size}:${file.lastModified}` : "";

const buildResumeSourceKey = (resume) =>
  resume
    ? `resume:${resume._id || "draft"}`
    : "";

const buildTextSourceKey = (text) => {
  const trimmed = String(text || "").trim();
  if (!trimmed) return "";
  let hash = 0;
  for (let i = 0; i < trimmed.length; i += 1) {
    hash = (hash * 31 + trimmed.charCodeAt(i)) >>> 0;
  }
  return `text:${trimmed.length}:${hash}`;
};

/**
 * Step F8 — Option 2: Sticky Intake Rail + Results Stage Resume Analyzer.
 *
 * - Real saved resume selector & PDF/DOCX dropzone (zero mock scores or jargon)
 * - Dynamic Analyze Resume / Re-analyze CV button based on whether the active CV
 *   matches the last analyzed CV
 * - Single Target Domain selector, dynamic Location filter from backend jobs
 * - Priority skill-gap cards with one-click `+ Add to Resume` persistence
 * - Saved Scan History (`GET /api/career/history` & `DELETE /api/career/history/:id`)
 */
const CareerAssistant = () => {
  const locationRoute = useLocation();
  const routeState = locationRoute.state || null;
  const incomingResumeId = routeState?.resumeId || routeState?.resume?._id || "";
  const incomingDraftResume = useMemo(
    () => (routeState?.resume && !routeState.resume._id ? routeState.resume : null),
    [routeState],
  );

  const { resumes, isAuthenticated, authchecked, updateResume } = useResume();

  const [sourceModeOverride, setSourceModeOverride] = useState(() =>
    incomingResumeId || incomingDraftResume ? "resume" : null,
  );
  const [selectedResumeIdOverride, setSelectedResumeIdOverride] = useState(
    () => incomingResumeId || (incomingDraftResume ? "__draft__" : ""),
  );
  const [uploadedFile, setUploadedFile] = useState(null);
  const [pastedText, setPastedText] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const [domain, setDomain] = useState("All");
  const [domains, setDomains] = useState([]);
  const [locations, setLocations] = useState([]);

  const [activeTab, setActiveTab] = useState("jobs"); // jobs | gaps | history
  const [query, setQuery] = useState("");
  const [locationFilter, setLocationFilter] = useState("All");
  const [mode, setMode] = useState("All");
  const [skillFilter, setSkillFilter] = useState("");

  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [extractedSkills, setExtractedSkills] = useState([]);
  const [lastAnalyzedKey, setLastAnalyzedKey] = useState(null);
  const [skillsDirtySinceScan, setSkillsDirtySinceScan] = useState(false);
  const [addingSkill, setAddingSkill] = useState("");
  const [requestError, setRequestError] = useState("");

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [deletingHistoryId, setDeletingHistoryId] = useState(null);

  const autoAnalyzedRef = useRef(false);
  const skipNextJobsFetchRef = useRef(false);
  const metaLoadedRef = useRef(false);

  const resumeOptions = useMemo(() => {
    const list = Array.isArray(resumes) ? resumes : [];
    if (incomingDraftResume) {
      return [
        {
          ...incomingDraftResume,
          _id: "__draft__",
          title: incomingDraftResume.title || "Current Editor Draft",
        },
        ...list,
      ];
    }
    return list;
  }, [resumes, incomingDraftResume]);

  const effectiveSourceMode =
    sourceModeOverride ?? (resumeOptions.length > 0 ? "resume" : "upload");

  const effectiveSelectedResumeId = useMemo(() => {
    if (
      selectedResumeIdOverride &&
      resumeOptions.some((r) => r._id === selectedResumeIdOverride)
    ) {
      return selectedResumeIdOverride;
    }
    return resumeOptions[0]?._id || "";
  }, [resumeOptions, selectedResumeIdOverride]);

  const selectedResume = useMemo(
    () =>
      resumeOptions.find((r) => r._id === effectiveSelectedResumeId) || null,
    [resumeOptions, effectiveSelectedResumeId],
  );

  // Target saved resume for "+ Add to Resume" (must be a persisted resume with a real ID).
  const writableResume = useMemo(() => {
    if (selectedResume && selectedResume._id && selectedResume._id !== "__draft__") {
      return selectedResume;
    }
    return (Array.isArray(resumes) ? resumes : [])[0] || null;
  }, [selectedResume, resumes]);

  const writableResumeSkillSet = useMemo(() => {
    const list = parseSkills(writableResume?.skills);
    return new Set(list.map((s) => s.toLowerCase()));
  }, [writableResume]);

  // Fingerprint of the currently selected CV so the CTA dynamically shows
  // "Analyze Resume" for any new/unscanned CV and "Re-analyze Resume" only when the
  // currently displayed CV matches the active analysis.
  const currentSourceKey = useMemo(() => {
    if (effectiveSourceMode === "upload") {
      return buildFileSourceKey(uploadedFile);
    }
    if (effectiveSourceMode === "paste") {
      return buildTextSourceKey(pastedText);
    }
    return buildResumeSourceKey(selectedResume);
  }, [effectiveSourceMode, uploadedFile, pastedText, selectedResume]);

  const isCurrentCvAnalyzed = Boolean(
    analysis && currentSourceKey && lastAnalyzedKey === currentSourceKey,
  );

  const detectedDomain =
    analysis?.detected_domain || analysis?.detectedDomain || "";
  const selectedAnalysisDomain =
    analysis?.selected_domain || analysis?.selectedDomain || "";
  const effectiveDomain =
    domain !== "All" ? domain : detectedDomain || selectedAnalysisDomain || "All";

  const refreshHistory = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await careerApi.getHistory(15);
      const list = Array.isArray(res?.data?.history) ? res.data.history : [];
      setHistory(list);
    } catch {
      // Keep UI usable even if history fetch fails quietly.
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!authchecked) return undefined;
    let cancelled = false;

    const fetchInitialHistory = async () => {
      if (!isAuthenticated) {
        if (!cancelled) {
          setHistory([]);
          setHistoryLoading(false);
        }
        return;
      }
      try {
        const res = await careerApi.getHistory(15);
        if (cancelled) return;
        const list = Array.isArray(res?.data?.history) ? res.data.history : [];
        setHistory(list);
      } catch {
        // Ignore transient history load failure.
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    };

    const timer = window.setTimeout(() => {
      if (!cancelled && isAuthenticated) setHistoryLoading(true);
      fetchInitialHistory();
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [authchecked, isAuthenticated]);

  // Fetch live jobs, domains, and dynamic locations from backend.
  useEffect(() => {
    if (
      skipNextJobsFetchRef.current &&
      metaLoadedRef.current &&
      !query.trim() &&
      locationFilter === "All" &&
      mode === "All" &&
      !skillFilter.trim()
    ) {
      skipNextJobsFetchRef.current = false;
      return undefined;
    }
    skipNextJobsFetchRef.current = false;

    let active = true;
    const timer = window.setTimeout(async () => {
      setJobsLoading(true);
      try {
        const skillsParam = joinSkillsForQuery(extractedSkills);
        const response = await careerApi.getJobs({
          q: query,
          domain: effectiveDomain,
          location: locationFilter,
          mode,
          skill: skillFilter,
          ...(skillsParam ? { skills: skillsParam } : {}),
        });
        if (!active) return;

        setJobs(Array.isArray(response.data?.jobs) ? response.data.jobs : []);
        if (
          Array.isArray(response.data?.domains) &&
          response.data.domains.length > 0
        ) {
          setDomains(response.data.domains);
          metaLoadedRef.current = true;
        }
        if (Array.isArray(response.data?.locations)) {
          setLocations(response.data.locations);
        }
        setRequestError("");
      } catch (error) {
        if (!active) return;
        setJobs([]);
        setRequestError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load active job circulars right now.",
        );
      } finally {
        if (active) setJobsLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [
    effectiveDomain,
    extractedSkills,
    locationFilter,
    mode,
    query,
    skillFilter,
  ]);

  const executeAnalysis = useCallback(
    async ({
      modeOverride,
      fileOverride,
      resumeOverride,
      textOverride,
      targetDomain,
    }) => {
      const runMode = modeOverride ?? effectiveSourceMode;
      const fileToUse = fileOverride !== undefined ? fileOverride : uploadedFile;
      const resumeToUse =
        resumeOverride !== undefined ? resumeOverride : selectedResume;
      const textToUse = textOverride !== undefined ? textOverride : pastedText;
      const domainToUse = targetDomain ?? domain;

      if (runMode === "upload" && !fileToUse) {
        toast.error("Select a PDF or DOCX file first");
        return;
      }
      if (runMode === "paste" && String(textToUse || "").trim().length < 10) {
        toast.error("Paste at least a few words of your resume first");
        return;
      }
      if (runMode === "resume" && !resumeToUse) {
        toast.error("Select a saved resume, upload a file, or paste resume text");
        return;
      }

      setIsAnalyzing(true);
      setRequestError("");
      try {
        let response;
        if (runMode === "upload") {
          response = await careerApi.analyseFile(fileToUse, domainToUse);
        } else if (runMode === "paste") {
          response = await careerApi.analyseResume(
            {
              title: "Pasted Resume Text",
              summary: String(textToUse).trim(),
            },
            domainToUse,
          );
        } else {
          response = await careerApi.analyseResume(
            resumeToUse._id === "__draft__"
              ? { ...resumeToUse, _id: undefined }
              : resumeToUse,
            domainToUse,
          );
        }

        const nextAnalysis = response.data?.analysis || null;
        const skillsFromCv =
          response.data?.extracted_skills ||
          nextAnalysis?.extracted_skills ||
          nextAnalysis?.extractedSkills ||
          [];
        const matchedJobs =
          response.data?.jobs ||
          nextAnalysis?.matched_jobs ||
          nextAnalysis?.matchedJobs ||
          [];

        setAnalysis(nextAnalysis);
        setExtractedSkills(skillsFromCv);
        if (Array.isArray(matchedJobs)) {
          skipNextJobsFetchRef.current = true;
          setJobs(matchedJobs);
        }
        const analyzedFingerprint =
          runMode === "upload"
            ? buildFileSourceKey(fileToUse)
            : runMode === "paste"
              ? buildTextSourceKey(textToUse)
              : buildResumeSourceKey(resumeToUse);
        setLastAnalyzedKey(analyzedFingerprint);
        setSkillsDirtySinceScan(false);

        if (isAuthenticated) {
          refreshHistory();
        }
      } catch (error) {
        setRequestError(
          error.response?.data?.message ||
            error.message ||
            "Resume analysis could not be completed.",
        );
      } finally {
        setIsAnalyzing(false);
      }
    },
    [
      domain,
      effectiveSourceMode,
      isAuthenticated,
      pastedText,
      refreshHistory,
      selectedResume,
      uploadedFile,
    ],
  );

  // Auto-run once when user arrives via "Analyze" from Dashboard, Editor, or My Resumes.
  useEffect(() => {
    if (autoAnalyzedRef.current) return undefined;
    if (!incomingResumeId && !incomingDraftResume) return undefined;

    const target = incomingDraftResume
      ? {
          ...incomingDraftResume,
          _id: "__draft__",
          title: incomingDraftResume.title || "Current Editor Draft",
        }
      : resumes.find((r) => r._id === incomingResumeId) ||
        (routeState?.resume && routeState.resume._id === incomingResumeId
          ? routeState.resume
          : null);

    if (!target) return undefined;

    const timer = window.setTimeout(() => {
      if (autoAnalyzedRef.current) return;
      autoAnalyzedRef.current = true;
      executeAnalysis({
        modeOverride: "resume",
        resumeOverride: target,
        targetDomain: "All",
      });
    }, 0);

    return () => window.clearTimeout(timer);
  }, [
    executeAnalysis,
    incomingDraftResume,
    incomingResumeId,
    resumes,
    routeState,
  ]);

  const handleSelectFile = (file) => {
    if (!file) return;
    const validExt = /\.(pdf|docx)$/i.test(String(file.name || "").trim());
    const validMime =
      file.type === "application/pdf" ||
      file.type ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    if (!validExt && !validMime) {
      toast.error("Please select a PDF or DOCX resume file");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File must be 10 MB or smaller");
      return;
    }
    setSourceModeOverride("upload");
    setUploadedFile(file);
    setRequestError("");
    setSkillsDirtySinceScan(false);
    // Keep button dynamically as "Analyze Resume" for the newly chosen file.
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      handleSelectFile(file);
    }
  };

  const handleRemoveFile = () => {
    setUploadedFile(null);
    if (lastAnalyzedKey?.startsWith("file:")) {
      setAnalysis(null);
      setExtractedSkills([]);
      setLastAnalyzedKey(null);
    }
  };

  const handleClearPastedText = () => {
    setPastedText("");
    setRequestError("");
    if (lastAnalyzedKey?.startsWith("text:")) {
      setAnalysis(null);
      setExtractedSkills([]);
      setLastAnalyzedKey(null);
    }
  };

  const handleResumeChange = (nextId) => {
    setSelectedResumeIdOverride(nextId);
    setSourceModeOverride("resume");
    setSkillsDirtySinceScan(false);
  };

  const handleDomainChange = (nextDomain) => {
    setDomain(nextDomain);
    if (isCurrentCvAnalyzed) {
      executeAnalysis({ targetDomain: nextDomain });
    }
  };

  const handleAddSkillToResume = async (skillName) => {
    if (!writableResume?._id || !skillName) return;
    const normalizedSkill = String(skillName).trim();
    if (!normalizedSkill) return;

    const existingSkills = parseSkills(writableResume.skills);
    if (
      existingSkills.some(
        (item) => item.toLowerCase() === normalizedSkill.toLowerCase(),
      )
    ) {
      return;
    }

    setAddingSkill(normalizedSkill);
    try {
      const payload = {
        ...normalizeResume(writableResume),
        skills: [...existingSkills, normalizedSkill].join(", "),
      };
      const updated = await updateResume(writableResume._id, payload);
      if (updated && !Array.isArray(updated)) {
        setSkillsDirtySinceScan(true);
      }
    } finally {
      setAddingSkill("");
    }
  };

  const handleLoadHistoryRecord = (record) => {
    if (!record) return;
    const skills = Array.isArray(record.extractedSkills)
      ? record.extractedSkills
      : [];
    const gaps = Array.isArray(record.skillGaps) ? record.skillGaps : [];
    const recordDomain = record.selectedDomain || record.detectedDomain || "All";

    setDomain(recordDomain);
    setExtractedSkills(skills);
    setAnalysis({
      score: Math.round(Number(record.topMatchScore ?? record.score ?? 0)),
      match_score: Number(record.topMatchScore ?? 0),
      domain_readiness_score: Number(record.readinessScore ?? 0),
      detected_domain: record.detectedDomain || null,
      selected_domain: record.selectedDomain || record.detectedDomain || null,
      domain_confidence: record.domainConfidence
        ? { level: record.domainConfidence }
        : null,
      extracted_skills: skills,
      inferred_skills: Array.isArray(record.inferredSkills)
        ? record.inferredSkills
        : [],
      skillGaps: gaps,
      summary: record.summary || "",
      topJobTitle: record.topJobTitle || null,
      topJobCompany: record.topJobCompany || null,
    });

    if (record.resumeId && resumeOptions.some((r) => r._id === record.resumeId)) {
      setSourceModeOverride("resume");
      setSelectedResumeIdOverride(record.resumeId);
      setLastAnalyzedKey(`resume:${record.resumeId}`);
    } else {
      setLastAnalyzedKey(`history:${record.id}`);
    }
    setSkillsDirtySinceScan(false);
    setActiveTab("gaps");
    toast.success(`Loaded scan: ${record.fileName || recordDomain}`);
  };

  const handleDeleteHistory = async (id) => {
    if (!id || deletingHistoryId) return;
    setDeletingHistoryId(id);
    try {
      await careerApi.deleteHistory(id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      toast.success("Scan removed from history");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to remove scan",
      );
    } finally {
      setDeletingHistoryId(null);
    }
  };

  const activeDomainLabel =
    domain !== "All"
      ? domain
      : detectedDomain || selectedAnalysisDomain || "All Domains";

  const readinessScore = analysis
    ? Math.round(
        Number(
          analysis.domain_readiness_score ??
            analysis.domainReadinessScore ??
            analysis.domain_skill_analysis?.domain_readiness_score ??
            analysis.score ??
            0,
        ),
      )
    : null;

  const topMatchScore = analysis
    ? Math.round(
        Number(
          jobs[0]?.match_score ??
            jobs[0]?.match ??
            analysis.match_score ??
            analysis.score ??
            0,
        ),
      )
    : null;

  const skillGaps = useMemo(() => {
    if (!analysis) return [];
    const raw = analysis.skillGaps || analysis.skill_gaps || [];
    return raw.map(normalizeGapItem).filter((item) => Boolean(item.skill));
  }, [analysis]);

  const proficiencyBreakdown =
    analysis?.domain_skill_analysis?.proficiency_breakdown ||
    analysis?.domainSkillAnalysis?.proficiency_breakdown ||
    null;

  const hasJobFilters = Boolean(
    query.trim() ||
      locationFilter !== "All" ||
      mode !== "All" ||
      skillFilter.trim(),
  );

  const canAnalyze =
    !isAnalyzing &&
    ((effectiveSourceMode === "upload" && Boolean(uploadedFile)) ||
      (effectiveSourceMode === "paste" && pastedText.trim().length >= 10) ||
      (effectiveSourceMode === "resume" && Boolean(selectedResume)));

  const analyzeButtonLabel = isAnalyzing
    ? "Analyzing Resume..."
    : isCurrentCvAnalyzed
      ? "Re-analyze Resume"
      : "Analyze Resume";

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Resume Analyzer
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Scan a saved resume, uploaded file, or pasted resume text to match active
            job circulars and close priority skill gaps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {writableResume?._id && (
            <Link
              to={`/editor/${writableResume._id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
            >
              <Pencil className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              Edit Resume
            </Link>
          )}
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold shadow-2xs transition ${
                activeTab === "history"
                  ? "border-accent-200 bg-accent-50 text-accent-700"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              History ({history.length})
            </button>
          )}
        </div>
      </header>

      {requestError && (
        <StatusMessage tone="warning">{requestError}</StatusMessage>
      )}

      {/* Option 2: Sticky Intake Rail (Left) + Results Stage (Right) */}
      <div className="grid items-start gap-6 lg:grid-cols-[310px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)]">
        {/* LEFT RAIL — Sticky CV Source, Domain & Extracted Skills */}
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-20">
          <Card className="space-y-4 p-4 sm:p-5">
            {/* CV Source Switcher */}
            <div>
              <div
                role="tablist"
                aria-label="Resume input source"
                className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveSourceMode === "resume"}
                  onClick={() => setSourceModeOverride("resume")}
                  className={`inline-flex min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-2 text-xs font-semibold transition ${
                    effectiveSourceMode === "resume"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Saved</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveSourceMode === "upload"}
                  onClick={() => setSourceModeOverride("upload")}
                  className={`inline-flex min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-2 text-xs font-semibold transition ${
                    effectiveSourceMode === "upload"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <UploadCloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Upload</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveSourceMode === "paste"}
                  onClick={() => setSourceModeOverride("paste")}
                  className={`inline-flex min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-2 text-xs font-semibold transition ${
                    effectiveSourceMode === "paste"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <ClipboardPaste className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Paste</span>
                </button>
              </div>
            </div>

            {/* Source Input Area */}
            {effectiveSourceMode === "resume" ? (
              resumeOptions.length > 0 ? (
                <div>
                  <label
                    htmlFor="analyzer-resume-select"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Select Saved Resume
                  </label>
                  <select
                    id="analyzer-resume-select"
                    value={effectiveSelectedResumeId}
                    onChange={(e) => handleResumeChange(e.target.value)}
                    className="w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 transition focus:border-accent-500 focus:outline-none focus:ring-4 focus:ring-accent-500/15"
                  >
                    {resumeOptions.map((item) => {
                      const count = parseSkills(item.skills).length;
                      return (
                        <option key={item._id} value={item._id}>
                          {item.title || "Untitled Resume"}
                          {count > 0 ? ` (${count} skills)` : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center">
                  <p className="text-xs font-semibold text-slate-800">
                    {isAuthenticated
                      ? "No saved resumes yet"
                      : "Sign in to scan saved resumes"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {isAuthenticated
                      ? "Create a resume or switch to Upload File."
                      : "Or upload a PDF / DOCX file directly."}
                  </p>
                  <div className="mt-3 flex justify-center gap-2">
                    <Link
                      to={isAuthenticated ? "/editor/new" : "/login"}
                      className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700"
                    >
                      {isAuthenticated ? "New Resume" : "Sign in"}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setSourceModeOverride("upload")}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Upload Resume
                    </button>
                  </div>
                </div>
              )
            ) : effectiveSourceMode === "paste" ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="analyzer-paste-text"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Paste Resume or Profile Text
                  </label>
                  {pastedText.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearPastedText}
                      className="text-[11px] font-semibold text-slate-500 transition hover:text-slate-800"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <textarea
                  id="analyzer-paste-text"
                  rows={6}
                  value={pastedText}
                  onChange={(e) => {
                    setPastedText(e.target.value);
                    setRequestError("");
                    setSkillsDirtySinceScan(false);
                  }}
                  placeholder="Paste your resume text, skills list, or LinkedIn summary here..."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 transition focus:border-accent-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-accent-500/15"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Ideal for scanned PDFs or quick checks</span>
                  <span className="tabular-nums">
                    {pastedText.trim().length} chars
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <label
                  htmlFor="resume-upload"
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
                    isDragging
                      ? "border-accent-500 bg-accent-50/70"
                      : "border-slate-200 bg-slate-50/70 hover:border-accent-400 hover:bg-accent-50/30"
                  }`}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-accent-600 shadow-2xs ring-1 ring-slate-200/80">
                    <UploadCloud className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="mt-2.5 max-w-full truncate text-xs font-semibold text-slate-800">
                    {uploadedFile
                      ? uploadedFile.name
                      : "Drop PDF or DOCX here, or browse"}
                  </span>
                  <span className="mt-0.5 text-[11px] text-slate-500">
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
                      handleSelectFile(file);
                    }}
                  />
                </label>

                {uploadedFile && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-accent-200 bg-accent-50/60 px-3 py-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText
                        className="h-4 w-4 shrink-0 text-accent-600"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">
                          {uploadedFile.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatFileSize(uploadedFile.size)}
                          {isCurrentCvAnalyzed ? " · Analyzed" : " · Ready to scan"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveFile}
                      aria-label="Remove uploaded file"
                      className="shrink-0 rounded-md p-1 text-slate-400 transition hover:bg-white hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Single Target Domain Selector */}
            <div>
              <label
                htmlFor="analyzer-domain-select"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
              >
                <Layers className="h-3.5 w-3.5 text-accent-600" aria-hidden="true" />
                Target Domain
              </label>
              <select
                id="analyzer-domain-select"
                value={domain}
                onChange={(e) => handleDomainChange(e.target.value)}
                className="w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 transition focus:border-accent-500 focus:outline-none focus:ring-4 focus:ring-accent-500/15"
              >
                <option value="All">
                  {detectedDomain
                    ? `Auto-detect (${detectedDomain})`
                    : "Auto-detect from Resume"}
                </option>
                {domains.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Dynamic Primary Analyze / Re-analyze CTA */}
            <Button
              type="button"
              disabled={!canAnalyze}
              onClick={() => executeAnalysis({})}
              className="w-full bg-accent-600 py-2.5 hover:bg-accent-700 focus-visible:ring-accent-500/30"
            >
              {isAnalyzing ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : isCurrentCvAnalyzed ? (
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Radar className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{analyzeButtonLabel}</span>
              {!isAnalyzing && !isCurrentCvAnalyzed && (
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </Button>

            {skillsDirtySinceScan && (
              <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                <span>
                  Resume skills updated. Click{" "}
                  <strong>{analyzeButtonLabel}</strong> to refresh your score.
                </span>
              </div>
            )}
          </Card>

          {/* Extracted CV Profile Card (Shown once an analysis exists) */}
          {analysis && (
            <Card className="space-y-3.5 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Career Track
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900">
                    {detectedDomain || activeDomainLabel}
                  </p>
                </div>
                {detectedDomain && analysis?.domain_confidence?.level && (
                  <span className="shrink-0 rounded-full border border-accent-200 bg-accent-50 px-2.5 py-0.5 text-[11px] font-semibold text-accent-700">
                    {analysis.domain_confidence.level} confidence
                  </span>
                )}
              </div>

              {!detectedDomain && domain === "All" && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Select a Target Domain above to calculate skill gaps for this resume.
                </p>
              )}

              {domain !== "All" && detectedDomain && domain !== detectedDomain && (
                <div className="flex items-center justify-between rounded-lg border border-accent-100 bg-accent-50/50 px-3 py-2 text-xs">
                  <span className="text-slate-600">Target override</span>
                  <span className="font-semibold text-accent-700">{domain}</span>
                </div>
              )}

              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold text-slate-700">
                  Extracted Skills ({extractedSkills.length})
                </p>
                {extractedSkills.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {extractedSkills.map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800"
                      >
                        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {item}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">
                    No matching skills were extracted from this document.
                  </p>
                )}

                {(analysis?.inferred_skills || []).length > 0 && (
                  <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">
                    Related skills inferred:{" "}
                    <span className="font-medium text-slate-700">
                      {analysis.inferred_skills.join(", ")}
                    </span>
                  </p>
                )}
              </div>
            </Card>
          )}
        </aside>

        {/* RIGHT STAGE — Readiness KPIs & Tabbed Job Matches / Skill Gaps / History */}
        <section className="min-w-0 space-y-5">
          {/* Readiness KPI Strip (Real results only — zero fake 67/100 initial score) */}
          {analysis ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Card className="min-w-0 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Domain Readiness
                </p>
                <p
                  className={`font-display mt-1 text-2xl font-bold tabular-nums ${
                    readinessScore >= 70
                      ? "text-emerald-700"
                      : readinessScore >= 40
                        ? "text-amber-600"
                        : "text-slate-900"
                  }`}
                >
                  {readinessScore}%
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {activeDomainLabel}
                </p>
              </Card>

              <Card className="min-w-0 p-4">
                <p className="text-xs font-medium text-slate-500">Top Job Fit</p>
                <p className="font-display mt-1 text-2xl font-bold tabular-nums text-accent-700">
                  {topMatchScore}%
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {jobs[0]?.company_name ||
                    analysis.topJobCompany ||
                    "Active circulars"}
                </p>
              </Card>

              <Card className="min-w-0 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Priority Skill Gaps
                </p>
                <p
                  className={`font-display mt-1 text-2xl font-bold tabular-nums ${
                    skillGaps.length > 0 ? "text-amber-600" : "text-emerald-700"
                  }`}
                >
                  {skillGaps.length}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {skillGaps.length > 0
                    ? "Add missing skills below"
                    : "All core skills covered"}
                </p>
              </Card>
            </div>
          ) : (
            <Card className="flex flex-col gap-3 border-accent-100 bg-accent-50/40 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-100 text-accent-700">
                  <Radar className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Ready to scan your resume
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Choose a saved resume or upload a PDF/DOCX on the left to
                    score your match against live openings.
                  </p>
                </div>
              </div>
              {canAnalyze && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => executeAnalysis({})}
                  className="shrink-0 bg-accent-600 hover:bg-accent-700"
                >
                  Analyze Resume
                </Button>
              )}
            </Card>
          )}

          {/* Main Tabbed Workspace Card */}
          <Card className="min-w-0 overflow-hidden">
            {/* Tabs Bar */}
            <div
              role="tablist"
              aria-label="Resume Analyzer sections"
              className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50/80 p-2"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "jobs"}
                onClick={() => setActiveTab("jobs")}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition sm:flex-none sm:px-4 sm:text-sm ${
                  activeTab === "jobs"
                    ? "bg-white text-accent-700 shadow-2xs ring-1 ring-slate-200/80"
                    : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
                }`}
              >
                <Briefcase className="h-4 w-4" aria-hidden="true" />
                <span>Job Matches ({jobs.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "gaps"}
                onClick={() => setActiveTab("gaps")}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition sm:flex-none sm:px-4 sm:text-sm ${
                  activeTab === "gaps"
                    ? "bg-white text-accent-700 shadow-2xs ring-1 ring-slate-200/80"
                    : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
                }`}
              >
                <Lightbulb className="h-4 w-4" aria-hidden="true" />
                <span>Skill Gaps ({analysis ? skillGaps.length : 0})</span>
              </button>

              {isAuthenticated && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "history"}
                  onClick={() => setActiveTab("history")}
                  className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition sm:flex-none sm:px-4 sm:text-sm ${
                    activeTab === "history"
                      ? "bg-white text-accent-700 shadow-2xs ring-1 ring-slate-200/80"
                      : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
                  }`}
                >
                  <History className="h-4 w-4" aria-hidden="true" />
                  <span>Scan History ({history.length})</span>
                </button>
              )}
            </div>

            {/* TAB 1: JOB MATCHES */}
            {activeTab === "jobs" && (
              <div className="space-y-4 p-4 sm:p-5">
                {/* Filter Bar (No duplicate Domain dropdown!) */}
                <div className="space-y-2.5">
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search role, company, domain, or skill..."
                      aria-label="Search job circulars"
                      className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-accent-500 focus:outline-none focus:ring-4 focus:ring-accent-500/15"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery("")}
                        aria-label="Clear job search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <div className="grid gap-2 sm:grid-cols-3">
                    <label className="text-xs font-semibold text-slate-600">
                      <span className="mb-1 flex items-center gap-1 text-[11px] text-slate-500">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        Location
                      </span>
                      <select
                        value={locationFilter}
                        onChange={(e) => setLocationFilter(e.target.value)}
                        aria-label="Filter by location"
                        className="w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-accent-500 focus:outline-none"
                      >
                        <option value="All">All locations</option>
                        {locations.map((loc) => (
                          <option key={loc} value={loc}>
                            {loc}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="text-xs font-semibold text-slate-600">
                      <span className="mb-1 block text-[11px] text-slate-500">
                        Work Mode
                      </span>
                      <select
                        value={mode}
                        onChange={(e) => setMode(e.target.value)}
                        aria-label="Filter by work mode"
                        className="w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-accent-500 focus:outline-none"
                      >
                        <option value="All">All modes</option>
                        <option value="Remote">Remote</option>
                        <option value="Hybrid">Hybrid</option>
                        <option value="On-site">On-site</option>
                      </select>
                    </label>

                    <label className="text-xs font-semibold text-slate-600">
                      <span className="mb-1 block text-[11px] text-slate-500">
                        Required Skill
                      </span>
                      <input
                        type="text"
                        value={skillFilter}
                        onChange={(e) => setSkillFilter(e.target.value)}
                        placeholder="e.g. React, Python..."
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-accent-500 focus:outline-none"
                      />
                    </label>
                  </div>

                  {hasJobFilters && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setQuery("");
                          setLocationFilter("All");
                          setMode("All");
                          setSkillFilter("");
                        }}
                        className="text-xs font-semibold text-accent-600 hover:text-accent-700 hover:underline"
                      >
                        Reset job filters
                      </button>
                    </div>
                  )}
                </div>

                {/* Job Results */}
                {jobsLoading ? (
                  <div className="space-y-3" aria-busy="true">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="h-32 animate-pulse rounded-xl border border-slate-100 bg-slate-100/80"
                      />
                    ))}
                  </div>
                ) : jobs.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center">
                    <p className="text-sm font-semibold text-slate-800">
                      No matching job circulars
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Try broadening your search, domain, or location filters.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {jobs.map((job) => {
                      const requiredSkills =
                        job.required_skills || job.skills || [];
                      const matchingSkills =
                        job.matching_skills || job.matchingSkills || [];
                      const missingSkills =
                        job.missing_skills ||
                        job.missingSkills ||
                        job.skill_gap ||
                        [];
                      const matchingSet = new Set(
                        matchingSkills.map((item) => item.toLowerCase()),
                      );
                      const hasCvSkills = extractedSkills.length > 0;
                      const displayScore =
                        typeof job.match_score === "number"
                          ? Math.round(job.match_score)
                          : Math.round(Number(job.match ?? 0));

                      return (
                        <article
                          key={job.id}
                          className="rounded-xl border border-slate-200/90 bg-white p-4 transition hover:border-accent-200 hover:shadow-2xs"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2.5">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-bold text-slate-900">
                                  {job.job_title || job.title}
                                </h3>
                                {job.domain && (
                                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                                    {job.domain}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs text-slate-500">
                                {(() => {
                                  const loc = String(job.location || "").trim();
                                  const wm = String(
                                    job.workMode || job.work_mode || "",
                                  ).trim();
                                  const showWm =
                                    wm &&
                                    !loc.toLowerCase().includes(wm.toLowerCase());
                                  return [
                                    job.company_name || job.company,
                                    loc,
                                    showWm ? wm : "",
                                  ]
                                    .filter(Boolean)
                                    .join(" · ");
                                })()}
                              </p>
                            </div>

                            {hasCvSkills ? (
                              <span
                                className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold tabular-nums ${matchScoreBadgeClass(
                                  displayScore,
                                )}`}
                              >
                                {displayScore}% match
                              </span>
                            ) : (
                              <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                                Active
                              </span>
                            )}
                          </div>

                          {job.description && (
                            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                              {job.description}
                            </p>
                          )}

                          {/* Required Skills */}
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {requiredSkills.map((reqSkill) => {
                              const isMatched =
                                hasCvSkills &&
                                matchingSet.has(reqSkill.toLowerCase());
                              const alreadyOnResume = writableResumeSkillSet.has(
                                reqSkill.toLowerCase(),
                              );

                              if (isMatched) {
                                return (
                                  <span
                                    key={reqSkill}
                                    className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800"
                                  >
                                    <CheckCircle2
                                      className="h-3 w-3 shrink-0"
                                      aria-hidden="true"
                                    />
                                    {reqSkill}
                                  </span>
                                );
                              }

                              if (hasCvSkills && writableResume && !alreadyOnResume) {
                                return (
                                  <button
                                    key={reqSkill}
                                    type="button"
                                    disabled={addingSkill === reqSkill}
                                    onClick={() => handleAddSkillToResume(reqSkill)}
                                    title={`Add ${reqSkill} to ${writableResume.title || "resume"}`}
                                    className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                                  >
                                    <Plus className="h-3 w-3 shrink-0" aria-hidden="true" />
                                    {reqSkill}
                                  </button>
                                );
                              }

                              return (
                                <span
                                  key={reqSkill}
                                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${
                                    hasCvSkills
                                      ? "border-rose-200 bg-rose-50/70 text-rose-700"
                                      : "border-slate-200 bg-slate-50 text-slate-700"
                                  }`}
                                >
                                  {reqSkill}
                                </span>
                              );
                            })}
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                            {hasCvSkills ? (
                              missingSkills.length > 0 ? (
                                <span className="inline-flex items-center gap-1 font-medium text-rose-700">
                                  <AlertTriangle
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                  />
                                  {missingSkills.length} missing skill
                                  {missingSkills.length === 1 ? "" : "s"}
                                  {writableResume
                                    ? " — click a rose chip to add"
                                    : ""}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                  <CheckCircle2
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                  />
                                  All required skills matched
                                </span>
                              )
                            ) : (
                              <span>
                                {requiredSkills.length} required skill
                                {requiredSkills.length === 1 ? "" : "s"}
                              </span>
                            )}
                            {job.posted && <span>{job.posted}</span>}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: SKILL GAPS */}
            {activeTab === "gaps" && (
              <div className="space-y-5 p-4 sm:p-5">
                {!analysis ? (
                  <div className="rounded-xl border border-dashed border-accent-200 bg-accent-50/30 px-6 py-12 text-center">
                    <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent-100 text-accent-700">
                      <Lightbulb className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h2 className="mt-3 text-sm font-bold text-slate-900">
                      No skill gap report yet
                    </h2>
                    <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
                      Select a saved resume or upload a resume file on the left and
                      click <strong>Analyze Resume</strong> to inspect missing skills
                      by priority.
                    </p>
                    {canAnalyze && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => executeAnalysis({})}
                        className="mt-4 bg-accent-600 hover:bg-accent-700"
                      >
                        Analyze Resume
                      </Button>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Domain Summary + Proficiency Breakdown */}
                    {proficiencyBreakdown && (
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Skill Coverage · {activeDomainLabel}
                          </h2>
                          <span className="rounded-full border border-accent-200 bg-accent-50 px-2.5 py-0.5 text-xs font-bold text-accent-700">
                            {readinessScore}% readiness
                          </span>
                        </div>
                        <div className="grid gap-2.5 sm:grid-cols-3">
                          {["High", "Medium", "Low"].map((level) => {
                            const bucket = proficiencyBreakdown[level] || {
                              total: 0,
                              matched: 0,
                              missing: 0,
                            };
                            return (
                              <div
                                key={level}
                                className={`rounded-xl border p-3 text-xs ${priorityBadgeClass(
                                  level,
                                )}`}
                              >
                                <div className="flex items-center justify-between font-bold">
                                  <span>{level} Priority</span>
                                  <span className="tabular-nums">
                                    {bucket.matched}/{bucket.total}
                                  </span>
                                </div>
                                <p className="mt-1 text-[11px] opacity-80">
                                  {bucket.missing === 0
                                    ? "All skills covered"
                                    : `${bucket.missing} skill${
                                        bucket.missing === 1 ? "" : "s"
                                      } missing`}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Priority Skill Gaps List (Priority badges + "+ Add to Resume") */}
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Priority Skill Gaps ({skillGaps.length})
                        </h3>
                        {writableResume && skillGaps.length > 0 && (
                          <span className="text-[11px] text-slate-500">
                            Adding to:{" "}
                            <strong className="text-slate-700">
                              {writableResume.title || "Untitled Resume"}
                            </strong>
                          </span>
                        )}
                      </div>

                      {!selectedAnalysisDomain && domain === "All" ? (
                        <StatusMessage tone="info">
                          Select a Target Domain on the left to calculate your
                          missing skill gaps.
                        </StatusMessage>
                      ) : skillGaps.length === 0 ? (
                        <StatusMessage tone="success">
                          Your resume covers all core required skills for{" "}
                          <strong>{activeDomainLabel}</strong>.
                        </StatusMessage>
                      ) : (
                        <div className="space-y-2.5">
                          {skillGaps.map((gap) => {
                            const isAdded = writableResumeSkillSet.has(
                              gap.skill.toLowerCase(),
                            );
                            const isAddingThis = addingSkill === gap.skill;

                            return (
                              <div
                                key={gap.skill}
                                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between"
                              >
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-bold text-slate-900">
                                      {gap.skill}
                                    </span>
                                    <span
                                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${priorityBadgeClass(
                                        gap.level,
                                      )}`}
                                    >
                                      {gap.level} priority
                                    </span>
                                  </div>
                                  {gap.reason && (
                                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                                      {gap.reason}
                                    </p>
                                  )}
                                </div>

                                {writableResume && (
                                  <button
                                    type="button"
                                    disabled={isAdded || Boolean(addingSkill)}
                                    onClick={() =>
                                      handleAddSkillToResume(gap.skill)
                                    }
                                    className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                                      isAdded
                                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                        : "border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 disabled:opacity-50"
                                    }`}
                                  >
                                    {isAddingThis ? (
                                      <Loader2
                                        className="h-3.5 w-3.5 animate-spin"
                                        aria-hidden="true"
                                      />
                                    ) : isAdded ? (
                                      <Check
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <Plus
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                    )}
                                    {isAdded ? "Added" : "Add to Resume"}
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Recommended Next Steps */}
                    {Array.isArray(analysis.nextSteps) &&
                      analysis.nextSteps.length > 0 && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Recommended Next Steps
                          </h3>
                          <ul className="mt-2.5 space-y-2 text-xs text-slate-700">
                            {analysis.nextSteps.map((step) => (
                              <li key={step} className="flex items-start gap-2">
                                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-500" />
                                <span className="leading-relaxed">
                                  {cleanText(step)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                    {/* Per-Job Skill Breakdown */}
                    {jobs.length > 0 && (
                      <div className="space-y-2.5 border-t border-slate-100 pt-4">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Top Circulars Breakdown
                        </h3>
                        <div className="space-y-2">
                          {jobs.slice(0, 5).map((job) => {
                            const matched =
                              job.matching_skills || job.matchingSkills || [];
                            const missing =
                              job.missing_skills ||
                              job.missingSkills ||
                              job.skill_gap ||
                              [];
                            const score = Math.round(
                              Number(job.match_score ?? job.match ?? 0),
                            );
                            return (
                              <div
                                key={job.id}
                                className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 text-xs"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="truncate font-bold text-slate-900">
                                    {job.job_title || job.title}
                                    <span className="font-normal text-slate-500">
                                      {" "}
                                      · {job.company_name || job.company}
                                    </span>
                                  </span>
                                  <span className="shrink-0 font-bold tabular-nums text-accent-700">
                                    {score}%
                                  </span>
                                </div>
                                <p className="mt-1 text-slate-600">
                                  <strong className="text-emerald-700">
                                    Matched:
                                  </strong>{" "}
                                  {matched.length > 0 ? matched.join(", ") : "None"}
                                </p>
                                <p className="mt-0.5 text-slate-600">
                                  <strong className="text-rose-700">
                                    Missing:
                                  </strong>{" "}
                                  {missing.length > 0
                                    ? missing.join(", ")
                                    : "None (Full match)"}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* TAB 3: SAVED SCAN HISTORY */}
            {activeTab === "history" && isAuthenticated && (
              <div className="p-4 sm:p-5">
                {historyLoading ? (
                  <div className="space-y-2.5" aria-busy="true">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="h-18 animate-pulse rounded-xl bg-slate-100"
                      />
                    ))}
                  </div>
                ) : history.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center">
                    <Clock
                      className="mx-auto h-7 w-7 text-slate-300"
                      aria-hidden="true"
                    />
                    <p className="mt-2.5 text-sm font-semibold text-slate-800">
                      No saved scan history yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Every resume analysis you run while signed in is saved here
                      automatically.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {history.map((item) => {
                      const gapCount = Array.isArray(item.skillGaps)
                        ? item.skillGaps.length
                        : 0;
                      const score = Math.round(Number(item.readinessScore ?? 0));
                      const sourceLabel =
                        item.source === "pdf"
                          ? "PDF"
                          : item.source === "docx"
                            ? "DOCX"
                            : !item.resumeId && item.fileName === "Pasted Resume Text" || item.fileName === "Pasted CV Text"
                              ? "Pasted Text"
                              : "Saved Resume";

                      return (
                        <div
                          key={item.id}
                          className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-accent-200 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate text-sm font-bold text-slate-900">
                                {item.fileName ||
                                  item.selectedDomain ||
                                  "Resume Scan"}
                              </p>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                                {sourceLabel}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {item.selectedDomain ||
                                item.detectedDomain ||
                                "General"}{" "}
                              · {formatShortDate(item.createdAt)} · {gapCount}{" "}
                              gap{gapCount === 1 ? "" : "s"}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold tabular-nums text-emerald-700">
                              {score}% ready
                            </span>
                            <button
                              type="button"
                              onClick={() => handleLoadHistoryRecord(item)}
                              className="rounded-lg border border-accent-200 bg-accent-50 px-2.5 py-1.5 text-xs font-semibold text-accent-700 transition hover:bg-accent-100"
                            >
                              Load
                            </button>
                            <button
                              type="button"
                              disabled={deletingHistoryId === item.id}
                              onClick={() => handleDeleteHistory(item.id)}
                              aria-label="Delete scan history entry"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                            >
                              {deletingHistoryId === item.id ? (
                                <Loader2
                                  className="h-3.5 w-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </Card>
        </section>
      </div>
    </main>
  );
};

export default CareerAssistant;
