import { useEffect, useState } from "react";
import {
  FaArrowRight,
  FaBriefcase,
  FaCheckCircle,
  FaCloudUploadAlt,
  FaFileAlt,
  FaFilter,
  FaLightbulb,
  FaSearch,
  FaShieldAlt,
  FaSpinner,
  FaStar,
} from "react-icons/fa";
import { Button, Card, StatusMessage } from "./common/ui";
import { useResume } from "../contex/resumeContext";
import { careerApi } from "../services/platform";
import { mockCareerAnalysis, mockJobs, mockSkillGaps } from "../services/careerAssistantMock";

const CareerAssistant = () => {
  const [activeTab, setActiveTab] = useState("jobs");
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("All");
  const [mode, setMode] = useState("All");
  const [skill, setSkill] = useState("");
  const [uploadedFile, setUploadedFile] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [jobs, setJobs] = useState(mockJobs);
  const [requestError, setRequestError] = useState("");
  const { resumes } = useResume();

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const response = await careerApi.getJobs({ q: query, location, mode, skill });
        if (active) {
          setJobs(response.data.jobs || []);
          setRequestError("");
        }
      } catch (error) {
        if (active) {
          setJobs(mockJobs);
          setRequestError(error.message || "Career service is unavailable. Showing preview data.");
        }
      }
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [location, mode, query, skill]);

  const handleFile = (file) => {
    if (!file) return;
    setUploadedFile(file);
    setAnalysis(null);
  };

  const runAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      const response = uploadedFile
        ? await careerApi.analyseFile(uploadedFile)
        : await careerApi.analyseResume(resumes[0] || {});
      setAnalysis(response.data.analysis);
      setRequestError("");
    } catch (error) {
      setRequestError(error.message || "Resume analysis is unavailable.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">Career workspace</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Turn your resume into your next opportunity</h1>
        <p className="mt-3 text-slate-500">Explore job matches and skill-gap insights based on your resume. The service is ready for live job providers later.</p>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        {requestError && <StatusMessage tone="warning" className="lg:col-span-2">{requestError} Preview data is shown where available.</StatusMessage>}
        <Card className="p-6">
          <div className="flex items-start gap-4">
            <span className="rounded-xl bg-blue-50 p-3 text-blue-600"><FaCloudUploadAlt /></span>
            <div>
              <h2 className="font-bold text-slate-900">Analyze your resume</h2>
              <p className="mt-1 text-sm leading-6 text-slate-500">Upload a PDF or DOCX to identify strengths and gaps.</p>
            </div>
          </div>
          <label
            htmlFor="resume-upload"
            className="mt-6 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center transition hover:border-blue-400 hover:bg-blue-50/50"
          >
            <FaFileAlt className="text-2xl text-slate-400" />
            <span className="mt-3 text-sm font-semibold text-slate-700">{uploadedFile ? uploadedFile.name : "Drop your CV here or browse"}</span>
            <span className="mt-1 text-xs text-slate-500">PDF or DOCX · up to 10 MB</span>
              <input id="resume-upload" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="sr-only" onChange={(event) => handleFile(event.target.files?.[0])} />
          </label>
          {uploadedFile && (
            <div className="mt-4 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              <span className="flex items-center gap-2"><FaCheckCircle /> Ready to analyze</span>
              <button type="button" className="font-semibold hover:underline" onClick={() => setUploadedFile(null)}>Remove</button>
            </div>
          )}
          <Button className="mt-5 w-full" disabled={!uploadedFile || isAnalyzing} onClick={runAnalysis}>
            {isAnalyzing ? <><FaSpinner className="animate-spin" /> Analyzing...</> : <>Analyze resume <FaArrowRight /></>}
          </Button>
          <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-slate-400"><FaShieldAlt /> Your file stays private in this preview.</p>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex border-b border-slate-100 p-2" role="tablist" aria-label="Career assistant sections">
            {[
              { id: "jobs", label: "Job matches", icon: FaBriefcase },
              { id: "gaps", label: "Skill gaps", icon: FaLightbulb },
            ].map(({ id, label, icon: Icon }) => (
              <button type="button" role="tab" aria-selected={activeTab === id} key={id} onClick={() => setActiveTab(id)} className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold transition ${activeTab === id ? "bg-blue-50 text-blue-700" : "text-slate-500 hover:bg-slate-50"}`}>
                <Icon /> {label}
              </button>
            ))}
          </div>
          {activeTab === "jobs" ? (
            <div className="p-5">
              <div className="relative">
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
                <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search role, company or skill" aria-label="Search jobs" className="w-full rounded-lg border border-slate-200 px-3 py-2 pl-9 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <label className="text-xs font-semibold text-slate-500">
                  <span className="mb-1 flex items-center gap-1"><FaFilter /> Location</span>
                  <select value={location} onChange={(event) => setLocation(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm font-normal text-slate-700 outline-none focus:border-blue-500">
                    <option>All</option><option>Dhaka</option><option>Remote</option>
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-500">
                  <span className="mb-1 block">Work mode</span>
                  <select value={mode} onChange={(event) => setMode(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm font-normal text-slate-700 outline-none focus:border-blue-500">
                    <option>All</option><option>Remote</option><option>Hybrid</option><option>On-site</option>
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-500">
                  <span className="mb-1 block">Skill</span>
                  <input value={skill} onChange={(event) => setSkill(event.target.value)} placeholder="React, SQL..." className="w-full rounded-lg border border-slate-200 px-2 py-2 text-sm font-normal text-slate-700 outline-none focus:border-blue-500" />
                </label>
              </div>
              <div className="mt-4 space-y-3">
                {jobs.map((job) => (
                  <article key={job.id} className="rounded-xl border border-slate-100 p-4 transition hover:border-blue-200 hover:bg-blue-50/30">
                    <div className="flex items-start justify-between gap-3">
                      <div><h3 className="font-bold text-slate-900">{job.title}</h3><p className="mt-1 text-xs text-slate-500">{job.company} · {job.location}</p><p className="mt-1 text-[11px] text-slate-400">{job.source} · {job.workMode}</p></div>
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">{job.match}% match</span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">{job.skills.map((skill) => <span key={skill} className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-600">{skill}</span>)}</div>
                    <p className="mt-3 text-xs text-slate-400">{job.posted}</p>
                  </article>
                ))}
                {jobs.length === 0 && <p className="py-8 text-center text-sm text-slate-500">No mock matches found.</p>}
              </div>
            </div>
          ) : (
            <div className="p-5">
              {analysis ? <StatusMessage tone="success"><span className="flex items-center gap-2"><FaCheckCircle /> Analysis complete. Here are your highest-impact gaps.</span></StatusMessage> : <StatusMessage tone="info">Upload a resume to request personalized insights. The preview below shows the planned experience.</StatusMessage>}
              <div className="mt-5 space-y-4">{(analysis?.skillGaps || mockSkillGaps).map((gap) => <div key={gap.skill}><div className="flex items-center justify-between text-sm"><span className="font-semibold text-slate-800">{gap.skill}</span><span className={`text-xs font-bold ${gap.priority === "High" ? "text-rose-600" : "text-amber-600"}`}>{gap.priority} priority</span></div><div className="mt-2 h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-500" style={{ width: `${gap.progress}%` }} /></div><p className="mt-1 text-xs text-slate-500">{gap.reason}</p></div>)}</div>
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-6 bg-linear-to-br from-slate-900 to-blue-950 p-6 text-white">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="text-sm font-semibold text-blue-200">Resume snapshot</p><h2 className="mt-1 text-2xl font-black">{analysis?.score || mockCareerAnalysis.score}/100 career readiness</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">{analysis?.summary || mockCareerAnalysis.summary}</p></div>
          <div className="flex items-center gap-2 text-amber-300"><FaStar /> <span className="text-sm font-semibold text-white">{analysis ? "Live analysis" : "Preview insight"}</span></div>
        </div>
        <div className="mt-6 grid gap-3 text-sm sm:grid-cols-3">{mockCareerAnalysis.nextSteps.map((step) => <div key={step} className="rounded-lg bg-white/10 p-3 text-slate-200">{step}</div>)}</div>
      </Card>
    </main>
  );
};

export default CareerAssistant;
