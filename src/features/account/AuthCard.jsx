import { CheckCircle2, Sparkles } from "lucide-react";
import { TEMPLATES } from "../../utils/templates";
import TemplateThumbnail from "../../components/templates/TemplateThumbnail";

const ICON_TONES = {
  blue: "border-brand-200 bg-brand-50 text-brand-600",
  emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
  red: "border-red-200 bg-red-50 text-red-600",
  slate: "border-slate-200 bg-slate-100 text-slate-700",
};

const WORKSPACE_POINTS = [
  "6 distinct A4 layouts — switch anytime without re-typing",
  "Saved resume analysis history & live job circular matching",
  "Instant clean A4 PDF export on Web & Desktop",
];

/**
 * Option 1 — Split Studio Auth shell shared across Sign In, Register,
 * Forgot Password, Reset Password, and Confirm Email.
 *
 * Renders a pure white form column on desktop paired with a calm Clean Studio
 * showcase rail, and collapses cleanly into a crisp centered card on mobile.
 */
const AuthCard = ({
  icon: Icon,
  iconTone = "blue",
  title,
  subtitle,
  children,
}) => (
  <div className="min-h-[calc(100vh-4rem)] bg-slate-50 lg:grid lg:grid-cols-12 lg:bg-white">
    {/* Left: Focused Form Column */}
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-10 sm:px-6 lg:col-span-7 lg:min-h-0 lg:px-12 lg:py-14">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 lg:max-w-[390px] lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
        <div className="mb-6">
          {Icon && (
            <div
              className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border ${
                ICON_TONES[iconTone] || ICON_TONES.blue
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
          )}
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
              {subtitle}
            </p>
          )}
        </div>
        {children}
      </div>
    </div>

    {/* Right: Calm Clean Studio Workspace Preview */}
    <aside
      aria-label="ResumePilot workspace highlights"
      className="hidden border-l border-slate-200 bg-slate-50 lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-12"
    >
      <div className="mx-auto w-full max-w-sm space-y-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Clean Studio Workspace
        </span>

        <h2 className="font-display text-xl font-bold leading-snug tracking-tight text-slate-900">
          Your resumes, templates, and resume skill checks — always synced.
        </h2>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <TemplateThumbnail
            template={TEMPLATES["china-corporate-003"]}
            heightClass="h-44"
          />
          <div className="mt-3 flex items-center justify-between rounded-lg border border-accent-100 bg-accent-50/70 px-3 py-2 text-xs">
            <span className="font-semibold text-accent-800">
              Resume Analyzer + Builder
            </span>
            <span className="font-semibold text-emerald-700">A4 PDF Ready</span>
          </div>
        </div>
      </div>

      <ul className="mx-auto mt-8 w-full max-w-sm space-y-3 border-t border-slate-200 pt-6 text-xs text-slate-600">
        {WORKSPACE_POINTS.map((point) => (
          <li key={point} className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </aside>
  </div>
);

export default AuthCard;
