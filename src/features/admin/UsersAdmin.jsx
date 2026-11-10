import { useCallback, useState } from "react";
import { FaChevronLeft, FaChevronRight, FaLock, FaSearch, FaTrash, FaUsers } from "react-icons/fa";
import { useResume } from "../../contex/resumeContext";
import { adminApi } from "../../services/platform";
import { useApiQuery } from "../../hooks/useApiQuery";
import { useApiAction } from "../../hooks/useApiAction";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { Button, Card, StatusMessage } from "../../components/common/ui";
import { Badge, EmptyState, PageHeader, SkeletonRows } from "../../components/common/feedback";
import { Select } from "../../components/common/form";
import { ConfirmDialog } from "../../components/common/Modal";
import { ASSIGNABLE_ROLES, ROLES, ROLE_LABELS, ROLE_TONES, initials } from "../../utils/roles";
import { formatDate } from "./adminFormat";

const PAGE_SIZE = 20;
const ROLE_FILTERS = Object.values(ROLES).map((role) => ({ value: role, label: ROLE_LABELS[role] }));

/**
 * Super-admin only. Search, filter and paginate on the server; promote/demote
 * between user and admin; delete accounts. The super admin row is locked here
 * exactly as the API locks it.
 */
const UsersAdmin = () => {
  const { user: me } = useResume();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(0);
  const [toDelete, setToDelete] = useState(null);
  const term = useDebouncedValue(search.trim(), 300);

  const query = useApiQuery(
    useCallback(
      () => adminApi.listUsers({ limit: PAGE_SIZE, offset: page * PAGE_SIZE, ...(term ? { search: term } : {}), ...(role ? { role } : {}) }),
      [term, role, page],
    ),
    (d) => d,
  );
  const users = query.data?.users ?? [];
  const total = query.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const changeRole = useApiAction(useCallback((target, next) => adminApi.setUserRole(target._id, next), []), {
    success: (data) => (data.changed ? `${data.user.name} is now ${ROLE_LABELS[data.user.role].toLowerCase()}` : "No change"),
    error: "Could not change the role",
    onSuccess: () => query.reload(),
  });

  const remove = useApiAction(useCallback((target) => adminApi.deleteUser(target._id), []), {
    success: "User deleted",
    error: "Could not delete the user",
    onSuccess: () => {
      setToDelete(null);
      if (users.length === 1 && page > 0) setPage((p) => p - 1);
      else query.reload();
    },
  });

  const resetPage = (setter) => (event) => {
    setter(event.target.value);
    setPage(0);
  };

  return (
    <>
      <PageHeader
        eyebrow="Super admin"
        title="Users"
        description="Grant or revoke admin access and remove accounts. The super admin account can't be changed from here."
      />
      {query.errorMessage && <StatusMessage className="mb-4">{query.errorMessage}</StatusMessage>}

      <Card>
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-[1fr_200px]">
          <label className="relative">
            <span className="sr-only">Search users</span>
            <FaSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={resetPage(setSearch)} placeholder="Search by name or email" className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100" />
          </label>
          <Select aria-label="Role" value={role} onChange={resetPage(setRole)} options={ROLE_FILTERS} placeholder="All roles" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm md:min-w-[760px]">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-3 md:px-4 font-semibold">User</th>
                <th className="hidden md:table-cell px-3 py-3 md:px-4 font-semibold">Role</th>
                <th className="hidden md:table-cell px-3 py-3 md:px-4 font-semibold">Location</th>
                <th className="hidden md:table-cell px-3 py-3 md:px-4 font-semibold">Joined</th>
                <th className="px-3 py-3 md:px-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y divide-slate-100 ${query.loading && query.data ? "opacity-60" : ""}`}>
              {query.loading && !query.data && <SkeletonRows rows={6} cols={5} />}
              {users.map((u) => {
                const isSelf = u._id === me?._id;
                const locked = u.role === ROLES.SUPER_ADMIN || isSelf;
                return (
                  <tr key={u._id} className="transition hover:bg-slate-50/70">
                    <td className="max-w-[11rem] px-3 py-3 sm:max-w-none md:px-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-slate-700 to-slate-900 text-xs font-bold text-white">{initials(u.name)}</span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-800">
                            {u.name} {isSelf && <span className="ml-1 text-xs font-medium text-blue-600">(you)</span>}
                          </p>
                          <p className="truncate text-xs text-slate-500">{u.email}</p>
                          <Badge tone={ROLE_TONES[u.role]} className="mt-1 md:hidden">{ROLE_LABELS[u.role]}</Badge>
                        </div>
                      </div>
                    </td>
                    <td className="hidden md:table-cell px-3 py-3 md:px-4"><Badge tone={ROLE_TONES[u.role]}>{ROLE_LABELS[u.role]}</Badge></td>
                    <td className="hidden md:table-cell px-3 py-3 md:px-4 text-slate-500">{u.location || "—"}</td>
                    <td className="hidden md:table-cell px-3 py-3 md:px-4 text-slate-500">{formatDate(u.createdAt)}</td>
                    <td className="px-3 py-3 md:px-4">
                      {locked ? (
                        <span className="flex items-center justify-end gap-1.5 text-xs text-slate-400"><FaLock /> {isSelf ? "Your account" : "Protected"}</span>
                      ) : (
                        <div className="flex items-center justify-end gap-2">
                          <select
                            aria-label={`Role for ${u.email}`}
                            value={u.role}
                            disabled={changeRole.pending}
                            onChange={(e) => changeRole.run(u, e.target.value)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                          >
                            {ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                          </select>
                          <Button variant="ghost" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setToDelete(u)} aria-label={`Delete ${u.email}`}>
                            <FaTrash />
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {query.data && users.length === 0 && (
            <EmptyState icon={FaUsers} title="No users found" description="Try a different search or role filter." />
          )}
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          <span>{total} user{total === 1 ? "" : "s"} · page {Math.min(page + 1, pages)} of {pages}</span>
          <div className="flex gap-1">
            <Button variant="secondary" className="px-3 py-1.5" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} aria-label="Previous page"><FaChevronLeft /></Button>
            <Button variant="secondary" className="px-3 py-1.5" onClick={() => setPage((p) => p + 1)} disabled={page + 1 >= pages} aria-label="Next page"><FaChevronRight /></Button>
          </div>
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={() => remove.run(toDelete)}
        busy={remove.pending}
        title="Delete this user?"
        confirmLabel="Delete user"
        confirmText={toDelete?.email}
        message={
          <>
            <strong className="text-slate-800">{toDelete?.name}</strong> and all of their resumes will be permanently deleted. This
            cannot be undone.
          </>
        }
      />
    </>
  );
};

export default UsersAdmin;
