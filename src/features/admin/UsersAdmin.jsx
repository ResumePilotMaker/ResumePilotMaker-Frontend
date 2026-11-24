import { useCallback, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useResume } from "../../contex/resumeContext";
import { adminApi } from "../../services/platform";
import { useApiQuery } from "../../hooks/useApiQuery";
import { useApiAction } from "../../hooks/useApiAction";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { Button, Card, StatusMessage } from "../../components/common/ui";
import {
  Badge,
  EmptyState,
  PageHeader,
  SkeletonRows,
} from "../../components/common/feedback";
import { ConfirmDialog } from "../../components/common/Modal";
import {
  ASSIGNABLE_ROLES,
  ROLES,
  ROLE_LABELS,
  ROLE_TONES,
  initials,
} from "../../utils/roles";
import { formatDate } from "./adminFormat";

const PAGE_SIZE = 20;
const ROLE_FILTERS = Object.values(ROLES).map((role) => ({
  value: role,
  label: ROLE_LABELS[role],
}));

/**
 * Super-admin only. Server-paginated user management with role updates and
 * typed-email confirmation before deletion.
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
      () =>
        adminApi.listUsers({
          limit: PAGE_SIZE,
          offset: page * PAGE_SIZE,
          ...(term ? { search: term } : {}),
          ...(role ? { role } : {}),
        }),
      [term, role, page],
    ),
    (d) => d,
  );
  const users = query.data?.users ?? [];
  const total = query.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const changeRole = useApiAction(
    useCallback((target, next) => adminApi.setUserRole(target._id, next), []),
    {
      success: (data) =>
        data.changed
          ? `${data.user.name} is now ${ROLE_LABELS[data.user.role].toLowerCase()}`
          : "No change",
      error: "Could not change the role",
      onSuccess: () => query.reload(),
    },
  );

  const remove = useApiAction(
    useCallback((target) => adminApi.deleteUser(target._id), []),
    {
      success: "User deleted",
      error: "Could not delete the user",
      onSuccess: () => {
        setToDelete(null);
        if (users.length === 1 && page > 0) setPage((p) => p - 1);
        else query.reload();
      },
    },
  );

  return (
    <>
      <PageHeader
        eyebrow="Super Admin"
        title="Users"
        description="Manage user roles and accounts. The super admin account is protected."
      />

      {query.errorMessage && (
        <StatusMessage className="mb-4">{query.errorMessage}</StatusMessage>
      )}

      <Card className="min-w-0 overflow-hidden">
        <div className="space-y-3 border-b border-slate-100 p-4">
          <label className="relative block sm:max-w-md">
            <span className="sr-only">Search users</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search by name or email..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(0);
                }}
                aria-label="Clear user search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setRole("");
                  setPage(0);
                }}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  !role
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                All roles
              </button>
              {ROLE_FILTERS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setRole(role === opt.value ? "" : opt.value);
                    setPage(0);
                  }}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    role === opt.value
                      ? "bg-brand-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <span>
              <strong className="text-slate-800">{total}</strong> matching
              account{total === 1 ? "" : "s"}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm md:min-w-[740px]">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-3 font-semibold md:px-4">User</th>
                <th className="hidden px-3 py-3 font-semibold md:table-cell md:px-4">
                  Role
                </th>
                <th className="hidden px-3 py-3 font-semibold md:table-cell md:px-4">
                  Location
                </th>
                <th className="hidden px-3 py-3 font-semibold md:table-cell md:px-4">
                  Joined
                </th>
                <th className="px-3 py-3 text-right font-semibold md:px-4">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody
              className={`divide-y divide-slate-100 ${
                query.loading && query.data ? "opacity-60" : ""
              }`}
            >
              {query.loading && !query.data && <SkeletonRows rows={6} cols={5} />}
              {users.map((u) => {
                const isSelf = u._id === me?._id;
                const locked = u.role === ROLES.SUPER_ADMIN || isSelf;
                return (
                  <tr key={u._id} className="transition hover:bg-slate-50/70">
                    <td className="max-w-[11rem] px-3 py-3 sm:max-w-none md:px-4">
                      <div className="flex items-center gap-3">
                        {u.avatarUrl ? (
                          <img
                            src={u.avatarUrl}
                            alt={u.name || "User avatar"}
                            className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-slate-200"
                          />
                        ) : (
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-slate-700 to-slate-900 text-xs font-bold text-white">
                            {initials(u.name)}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">
                            {u.name}{" "}
                            {isSelf && (
                              <span className="ml-1 text-xs font-medium text-brand-600">
                                (you)
                              </span>
                            )}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {u.email}
                            {u.title ? ` · ${u.title}` : ""}
                          </p>
                          <Badge
                            tone={ROLE_TONES[u.role]}
                            className="mt-1 md:hidden"
                          >
                            {ROLE_LABELS[u.role]}
                          </Badge>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-3 py-3 md:table-cell md:px-4">
                      <Badge tone={ROLE_TONES[u.role]}>
                        {ROLE_LABELS[u.role]}
                      </Badge>
                    </td>
                    <td className="hidden px-3 py-3 text-xs text-slate-500 md:table-cell md:px-4">
                      {u.location || "—"}
                    </td>
                    <td className="hidden px-3 py-3 text-xs text-slate-500 md:table-cell md:px-4">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="px-3 py-3 md:px-4">
                      {locked ? (
                        <span className="flex items-center justify-end gap-1.5 text-xs text-slate-400">
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          {isSelf ? "Your account" : "Protected"}
                        </span>
                      ) : (
                        <div className="flex items-center justify-end gap-1.5">
                          <select
                            aria-label={`Role for ${u.email}`}
                            value={u.role}
                            disabled={changeRole.pending}
                            onChange={(e) => changeRole.run(u, e.target.value)}
                            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-brand-500 focus:outline-none"
                          >
                            {ASSIGNABLE_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {ROLE_LABELS[r]}
                              </option>
                            ))}
                          </select>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-slate-400 hover:bg-red-50 hover:text-red-600"
                            onClick={() => setToDelete(u)}
                            aria-label={`Delete ${u.email}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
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
            <EmptyState
              icon={Users}
              title="No users found"
              description="Try a different search or role filter."
            />
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          <span>
            {total} user{total === 1 ? "" : "s"} · page{" "}
            {Math.min(page + 1, pages)} of {pages}
          </span>
          <div className="flex gap-1">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              aria-label="Previous page"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((p) => p + 1)}
              disabled={page + 1 >= pages}
              aria-label="Next page"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => !remove.pending && setToDelete(null)}
        onConfirm={() => remove.run(toDelete)}
        busy={remove.pending}
        title="Delete this user?"
        confirmLabel="Delete user"
        confirmText={toDelete?.email}
        message={
          <>
            <strong className="font-semibold text-slate-900">
              {toDelete?.name}
            </strong>{" "}
            and all of their resumes will be permanently deleted. This cannot be
            undone.
          </>
        }
      />
    </>
  );
};

export default UsersAdmin;
