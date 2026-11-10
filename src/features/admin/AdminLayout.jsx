import { NavLink, Outlet } from "react-router-dom";
import { FaUserShield } from "react-icons/fa";
import { ADMIN_NAV } from "./adminNav";
import { useResume } from "../../contex/resumeContext";
import { Badge } from "../../components/common/feedback";
import { ROLE_LABELS, ROLE_TONES, can, getRole } from "../../utils/roles";

const linkClass = ({ isActive }) =>
  `flex min-w-max items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition lg:min-w-0 ${
    isActive ? "bg-white/10 text-white shadow-inner" : "text-slate-400 hover:bg-white/5 hover:text-white"
  }`;

const AdminLayout = () => {
  const { user } = useResume();
  const role = getRole(user);
  const items = ADMIN_NAV.filter((item) => can(user, item.permission));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl bg-linear-to-b from-slate-900 to-slate-950 p-3 shadow-xl">
            <div className="hidden items-center gap-3 border-b border-white/10 px-2 pb-4 pt-2 lg:flex">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-amber-400 to-orange-500 text-white shadow">
                <FaUserShield />
              </span>
              <div>
                <p className="text-sm font-bold text-white">Admin console</p>
                <Badge tone={ROLE_TONES[role]} className="mt-1">{ROLE_LABELS[role]}</Badge>
              </div>
            </div>
            <nav aria-label="Admin sections" className="flex gap-1 overflow-x-auto pt-0 lg:flex-col lg:pt-3">
              {items.map(({ to, end, label, icon: Icon }) => (
                <NavLink key={to} to={to} end={end} className={linkClass}>
                  <Icon aria-hidden="true" /> {label}
                </NavLink>
              ))}
            </nav>
          </div>
        </aside>
        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
