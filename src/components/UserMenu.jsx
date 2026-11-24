import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Shield,
  ShieldCheck,
  User,
} from "lucide-react";
import { Badge } from "./common/feedback";
import { PERMISSIONS, ROLE_LABELS, ROLE_TONES, can, getRole, initials } from "../utils/roles";

/**
 * Account dropdown used in both the public navbar and the Clean Studio workspace
 * top bar. Closes on outside click, Escape, and navigation.
 */
const UserMenu = ({ user, onLogout, onNavigate }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const menuId = useId();
  const role = getRole(user);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (!ref.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const go = () => {
    setOpen(false);
    onNavigate?.();
  };

  const item =
    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        className="flex items-center gap-2 rounded-lg border border-transparent px-2 py-1.5 transition hover:border-slate-200 hover:bg-slate-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20"
      >
        {user?.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user?.name || "Profile"}
            className="h-7 w-7 rounded-full border border-slate-200 object-cover"
          />
        ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
            {initials(user?.name)}
          </span>
        )}
        <span className="hidden max-w-32 truncate text-sm font-semibold text-slate-700 sm:inline">
          {user?.name || "Account"}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-400 transition ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 z-60 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          <div className="flex items-center gap-3 border-b border-slate-100 px-3 pb-3 pt-2">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user?.name || "Profile"}
                className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                {initials(user?.name)}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
              <Badge tone={ROLE_TONES[role]} className="mt-1.5">
                {ROLE_LABELS[role]}
              </Badge>
            </div>
          </div>

          <div className="py-1">
            <Link role="menuitem" to="/dashboard" onClick={go} className={item}>
              <LayoutDashboard className="h-4 w-4 text-slate-400" />
              Dashboard
            </Link>
            <Link role="menuitem" to="/profile" onClick={go} className={item}>
              <User className="h-4 w-4 text-slate-400" />
              Profile &amp; Settings
            </Link>
            <Link role="menuitem" to="/profile?tab=security" onClick={go} className={item}>
              <Shield className="h-4 w-4 text-slate-400" />
              Password &amp; Security
            </Link>
            {can(user, PERMISSIONS.ADMIN_CONSOLE) && (
              <Link
                role="menuitem"
                to="/admin"
                onClick={go}
                className={`${item} text-accent-700 hover:bg-accent-50 hover:text-accent-800`}
              >
                <ShieldCheck className="h-4 w-4 text-accent-600" />
                Admin Console
              </Link>
            )}
          </div>

          <div className="border-t border-slate-100 pt-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className={`${item} w-full text-red-600 hover:bg-red-50 hover:text-red-700`}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserMenu;
