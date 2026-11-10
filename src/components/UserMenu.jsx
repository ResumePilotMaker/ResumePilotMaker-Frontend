import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaChevronDown, FaShieldAlt, FaSignOutAlt, FaUserCircle, FaUserShield } from "react-icons/fa";
import { Badge } from "./common/feedback";
import { PERMISSIONS, ROLE_LABELS, ROLE_TONES, can, getRole, initials } from "../utils/roles";

/**
 * Account dropdown in the navbar: identity, role, profile/security links and
 * (for admins) the admin console. Closes on outside click, Escape and
 * navigation; fully keyboard reachable.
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

  const item = "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        className="flex items-center gap-2 rounded-xl px-2 py-1.5 transition hover:bg-slate-100"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-linear-to-br from-blue-600 to-indigo-600 text-xs font-bold text-white shadow-sm">
          {initials(user?.name)}
        </span>
        <span className="hidden max-w-32 truncate text-sm font-semibold text-slate-700 xl:inline">{user?.name || "Account"}</span>
        <FaChevronDown className={`text-xs text-slate-400 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div id={menuId} role="menu" className="absolute right-0 z-60 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
          <div className="border-b border-slate-100 px-3 pb-3 pt-2">
            <p className="truncate text-sm font-bold text-slate-900">{user?.name}</p>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
            <Badge tone={ROLE_TONES[role]} className="mt-2">{ROLE_LABELS[role]}</Badge>
          </div>
          <div className="py-1.5">
            <Link role="menuitem" to="/profile" onClick={go} className={item}>
              <FaUserCircle className="text-slate-400" /> Profile
            </Link>
            <Link role="menuitem" to="/profile?tab=security" onClick={go} className={item}>
              <FaShieldAlt className="text-slate-400" /> Password & security
            </Link>
            {can(user, PERMISSIONS.ADMIN_CONSOLE) && (
              <Link role="menuitem" to="/admin" onClick={go} className={`${item} text-indigo-700`}>
                <FaUserShield className="text-indigo-500" /> Admin console
              </Link>
            )}
          </div>
          <div className="border-t border-slate-100 pt-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className={`${item} w-full text-red-600 hover:bg-red-50`}
            >
              <FaSignOutAlt /> Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserMenu;
