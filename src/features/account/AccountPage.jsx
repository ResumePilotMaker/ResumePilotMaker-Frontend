import { useCallback, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  Mail,
  MapPin,
  Phone,
  Shield,
  ShieldCheck,
  User,
} from "lucide-react";
import { useResume } from "../../contex/resumeContext";
import { Card } from "../../components/common/ui";
import { Badge } from "../../components/common/feedback";
import { ROLE_LABELS, ROLE_TONES, getRole, initials } from "../../utils/roles";
import ProfileForm from "./ProfileForm";
import SecurityForm from "./SecurityForm";
import EmailForm from "./EmailForm";

const TABS = [
  {
    id: "profile",
    label: "Personal Profile",
    description: "Photo, name & contact",
    icon: User,
  },
  {
    id: "security",
    label: "Password & Security",
    description: "Password & sessions",
    icon: Shield,
  },
  {
    id: "email",
    label: "Email Address",
    description: "Sign-in verification",
    icon: Mail,
  },
];

const formatDate = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "—";
};

/**
 * Step F9 — Option 1: Clean Studio Vertical Settings (`/profile`).
 *
 * The active tab stays synced with the URL (`?tab=security`, `?tab=email`) so
 * reloads and deep links work seamlessly. Photo upload lives in a single
 * unified instant-save control inside ProfileForm (zero duplicate uploaders).
 */
const AccountPage = () => {
  const { user } = useResume();
  const [params, setParams] = useSearchParams();
  const active = TABS.some((t) => t.id === params.get("tab"))
    ? params.get("tab")
    : "profile";
  const [focusTab, setFocusTab] = useState(null);

  const selectTab = useCallback(
    (id) => {
      setParams(id === "profile" ? {} : { tab: id }, { replace: true });
      setFocusTab(id);
    },
    [setParams],
  );

  const role = getRole(user);

  const checklist = useMemo(
    () => [
      { key: "name", label: "Full name", done: Boolean(user?.name?.trim()) },
      { key: "avatar", label: "Profile photo", done: Boolean(user?.avatarUrl) },
      { key: "phone", label: "Phone number", done: Boolean(user?.phone?.trim()) },
      { key: "location", label: "Location", done: Boolean(user?.location?.trim()) },
      { key: "bio", label: "Professional bio", done: Boolean(user?.bio?.trim()) },
    ],
    [user],
  );

  const completeness = useMemo(() => {
    const doneCount = checklist.filter((item) => item.done).length;
    return Math.round((doneCount / checklist.length) * 100);
  }, [checklist]);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      {/* Clean Studio Page Header */}
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Profile &amp; Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your personal details, password, and sign-in email.
        </p>
      </header>

      {/* Option 1: Left Vertical Settings Rail + Right Focused Panel */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <aside className="min-w-0 space-y-4 lg:col-span-4">
          {/* Compact Identity Summary Card */}
          <Card className="min-w-0 space-y-4 p-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-linear-to-br from-brand-600 to-accent-600 text-base font-bold text-white shadow-2xs">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user?.name || "Profile photo"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>{initials(user?.name)}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {user?.name || "Account"}
                  </p>
                  <Badge tone={ROLE_TONES[role]}>{ROLE_LABELS[role]}</Badge>
                </div>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {user?.email}
                </p>
              </div>
            </div>

            {/* Compact Metadata */}
            <div className="space-y-1.5 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <Calendar
                  className="h-3.5 w-3.5 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
                <span>Joined {formatDate(user?.createdAt)}</span>
              </div>
              {user?.location && (
                <div className="flex items-center gap-2 text-slate-700">
                  <MapPin
                    className="h-3.5 w-3.5 shrink-0 text-slate-400"
                    aria-hidden="true"
                  />
                  <span className="truncate">{user.location}</span>
                </div>
              )}
              {user?.phone && (
                <div className="flex items-center gap-2 text-slate-700">
                  <Phone
                    className="h-3.5 w-3.5 shrink-0 text-slate-400"
                    aria-hidden="true"
                  />
                  <span className="truncate">{user.phone}</span>
                </div>
              )}
            </div>

            {/* Profile Completeness */}
            <div className="space-y-2.5 border-t border-slate-100 pt-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">
                  Profile completeness
                </span>
                <span className="font-bold tabular-nums text-brand-700">
                  {completeness}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    completeness === 100 ? "bg-emerald-500" : "bg-brand-600"
                  }`}
                  style={{ width: `${completeness}%` }}
                />
              </div>
              <ul className="space-y-1.5 pt-1 text-xs">
                {checklist.map((item) => (
                  <li
                    key={item.key}
                    className={`flex items-center gap-2 ${
                      item.done
                        ? "font-medium text-slate-700"
                        : "text-slate-400"
                    }`}
                  >
                    {item.done ? (
                      <CheckCircle2
                        className="h-3.5 w-3.5 shrink-0 text-emerald-500"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="h-3.5 w-3.5 shrink-0 text-slate-300"
                        aria-hidden="true"
                      />
                    )}
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          {/* Vertical Settings Navigation */}
          <Card className="min-w-0 p-1.5">
            <nav
              aria-label="Account settings"
              role="tablist"
              className="flex gap-1 overflow-x-auto lg:flex-col"
            >
              {TABS.map(({ id, label, description, icon: Icon }) => {
                const isActive = active === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    id={`tab-${id}`}
                    aria-selected={isActive}
                    aria-controls={`panel-${id}`}
                    onClick={() => selectTab(id)}
                    className={`flex min-w-max items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition lg:min-w-0 ${
                      isActive
                        ? "bg-brand-50 text-brand-700"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          isActive
                            ? "bg-brand-600 text-white"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span>
                        <span className="block text-xs font-bold sm:text-sm">
                          {label}
                        </span>
                        <span
                          className={`hidden text-[11px] lg:block ${
                            isActive ? "text-brand-600/80" : "text-slate-400"
                          }`}
                        >
                          {description}
                        </span>
                      </span>
                    </span>
                    {isActive && (
                      <span className="hidden h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600 lg:inline-block" />
                    )}
                  </button>
                );
              })}
            </nav>
          </Card>

          {/* Admin Console Shortcut */}
          {role !== "user" && (
            <Link
              to="/admin"
              className="flex items-center justify-between rounded-xl border border-accent-200 bg-accent-50/70 px-4 py-3.5 text-sm font-bold text-accent-700 transition hover:bg-accent-100/80"
            >
              <span className="flex items-center gap-2.5">
                <ShieldCheck className="h-4.5 w-4.5 text-accent-600" aria-hidden="true" />
                Open Admin Console
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </aside>

        {/* Right Active Settings Panel */}
        <Card
          className="min-w-0 p-5 sm:p-7 lg:col-span-8"
          role="tabpanel"
          id={`panel-${active}`}
          aria-labelledby={`tab-${active}`}
        >
          {active === "profile" && (
            <ProfileForm
              autoFocus={focusTab === "profile"}
              onSelectEmailTab={() => selectTab("email")}
            />
          )}
          {active === "security" && (
            <SecurityForm autoFocus={focusTab === "security"} />
          )}
          {active === "email" && (
            <EmailForm autoFocus={focusTab === "email"} />
          )}
        </Card>
      </div>
    </main>
  );
};

export default AccountPage;
