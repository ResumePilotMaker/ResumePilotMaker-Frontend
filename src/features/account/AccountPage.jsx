import { useCallback, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  FaCalendarAlt,
  FaEnvelope,
  FaIdCard,
  FaMapMarkerAlt,
  FaPhone,
  FaShieldAlt,
  FaUserCog,
} from "react-icons/fa";
import { useResume } from "../../contex/resumeContext";
import { Card } from "../../components/common/ui";
import { Badge } from "../../components/common/feedback";
import { ROLE_LABELS, ROLE_TONES, getRole, initials } from "../../utils/roles";
import ProfileForm from "./ProfileForm";
import SecurityForm from "./SecurityForm";
import EmailForm from "./EmailForm";

const TABS = [
  { id: "profile", label: "Profile", icon: FaIdCard, description: "Your name and contact details" },
  { id: "security", label: "Security", icon: FaShieldAlt, description: "Change your password" },
  { id: "email", label: "Email", icon: FaEnvelope, description: "Change your sign-in email" },
];

const formatDate = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
    : "—";
};

/**
 * /profile — the signed-in user's account centre. The active tab lives in the
 * URL (?tab=security) so it survives reloads and can be linked to.
 */
const AccountPage = () => {
  const { user, resumes } = useResume();
  const [params, setParams] = useSearchParams();
  const active = TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "profile";
  const [focusTab, setFocusTab] = useState(null);

  const selectTab = useCallback(
    (id) => {
      setParams(id === "profile" ? {} : { tab: id }, { replace: true });
      setFocusTab(id);
    },
    [setParams],
  );

  const role = getRole(user);
  const completeness = useMemo(() => {
    const fields = [user?.name, user?.email, user?.phone, user?.location, user?.bio];
    return Math.round((fields.filter(Boolean).length / fields.length) * 100);
  }, [user]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Identity header */}
      <Card className="overflow-hidden">
        <div className="h-28 bg-linear-to-r from-blue-600 via-indigo-600 to-violet-600" />
        <div className="flex flex-col gap-4 px-6 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="-mt-12 flex items-end gap-4">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-linear-to-br from-slate-800 to-slate-950 text-3xl font-black text-white shadow-lg">
              {initials(user?.name)}
            </div>
            <div className="pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black text-slate-900">{user?.name}</h1>
                <Badge tone={ROLE_TONES[role]}>{ROLE_LABELS[role]}</Badge>
              </div>
              <p className="text-sm text-slate-500">{user?.email}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
            <span className="flex items-center gap-1.5">
              <FaCalendarAlt className="text-slate-400" /> Joined {formatDate(user?.createdAt)}
            </span>
            {user?.location && (
              <span className="flex items-center gap-1.5">
                <FaMapMarkerAlt className="text-slate-400" /> {user.location}
              </span>
            )}
            {user?.phone && (
              <span className="flex items-center gap-1.5">
                <FaPhone className="text-slate-400" /> {user.phone}
              </span>
            )}
          </div>
        </div>
      </Card>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Side navigation */}
        <aside className="min-w-0 space-y-4">
          <Card className="p-2">
            <nav aria-label="Account settings" role="tablist" aria-orientation="vertical" className="flex gap-1 overflow-x-auto lg:flex-col">
              {TABS.map(({ id, label, icon: Icon, description }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`tab-${id}`}
                  aria-selected={active === id}
                  aria-controls={`panel-${id}`}
                  onClick={() => selectTab(id)}
                  className={`flex min-w-max items-center gap-3 rounded-xl px-3.5 py-3 text-left transition lg:min-w-0 ${
                    active === id ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Icon className={active === id ? "text-blue-600" : "text-slate-400"} />
                  <span>
                    <span className="block text-sm font-semibold">{label}</span>
                    <span className="hidden text-xs text-slate-500 lg:block">{description}</span>
                  </span>
                </button>
              ))}
            </nav>
          </Card>

          <Card className="hidden p-5 lg:block">
            <p className="text-sm font-semibold text-slate-700">Profile completeness</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-linear-to-r from-blue-500 to-indigo-600 transition-all" style={{ width: `${completeness}%` }} />
            </div>
            <p className="mt-2 text-xs text-slate-500">{completeness}% complete · {resumes.length} resume{resumes.length === 1 ? "" : "s"}</p>
          </Card>

          {role !== "user" && (
            <Link
              to="/admin"
              className="hidden items-center gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 lg:flex"
            >
              <FaUserCog /> Open admin console
            </Link>
          )}
        </aside>

        {/* Active panel */}
        <Card className="p-6 sm:p-8" role="tabpanel" id={`panel-${active}`} aria-labelledby={`tab-${active}`}>
          {active === "profile" && <ProfileForm autoFocus={focusTab === "profile"} />}
          {active === "security" && <SecurityForm autoFocus={focusTab === "security"} />}
          {active === "email" && <EmailForm autoFocus={focusTab === "email"} />}
        </Card>
      </div>
    </div>
  );
};

export default AccountPage;
