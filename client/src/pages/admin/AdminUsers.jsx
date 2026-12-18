import { useEffect, useState } from "react";
import { Loader2, Lock, LogOut, Search, ShieldCheck, Trash2, UserCheck, UserX } from "lucide-react";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import FormAlert from "../../components/common/FormAlert.jsx";
import FormField from "../../components/common/FormField.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import useFetch from "../../hooks/useFetch.js";
import useToast from "../../hooks/useToast.js";
import {
  deleteUserAccount,
  forceUserLogout,
  getUserDetails,
  listUsers,
  setUserActive,
} from "../../services/adminService.js";
import { formatRelative } from "../../utils/dates.js";
import { getErrorMessage, getFieldErrors } from "../../utils/errors.js";

const selectClass =
  "rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/40";

const actionText = {
  disable: {
    title: "Disable this account?",
    confirm: "Disable",
    text: "The person is locked out immediately and cannot log in or use Telegram until you enable the account again. Their data is kept.",
  },
  enable: {
    title: "Enable this account?",
    confirm: "Enable",
    text: "The person can log in and use OmniBuddy again.",
  },
  logout: {
    title: "Sign this person out everywhere?",
    confirm: "Sign out",
    text: "All their logged-in devices are signed out. They can log in again with their password.",
  },
  delete: {
    title: "Delete this account permanently?",
    confirm: "Delete account",
    text: "The account and ALL its conversations, messages, documents, reminders and memories are permanently deleted. This cannot be undone.",
  },
};

export default function AdminUsers() {
  const toast = useToast();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const [expandedId, setExpandedId] = useState(null);
  const [details, setDetails] = useState(null); // { loading, error, data }

  const [action, setAction] = useState(null); // { type, user }
  const [password, setPassword] = useState("");
  const [typedEmail, setTypedEmail] = useState("");
  const [working, setWorking] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, loading, error, reload } = useFetch(
    () => listUsers({ search, role, status, page, limit: 15 }),
    [search, role, status, page]
  );

  const toggleDetails = async (user) => {
    if (expandedId === user.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(user.id);
    setDetails({ loading: true, error: "", data: null });
    try {
      setDetails({ loading: false, error: "", data: await getUserDetails(user.id) });
    } catch (err) {
      setDetails({ loading: false, error: getErrorMessage(err), data: null });
    }
  };

  const openAction = (type, user) => {
    setAction({ type, user });
    setPassword("");
    setTypedEmail("");
    setActionError("");
  };

  const closeAction = () => {
    if (!working) setAction(null);
  };

  const runAction = async () => {
    const { type, user } = action;
    setWorking(true);
    setActionError("");

    try {
      if (type === "disable") await setUserActive(user.id, false);
      if (type === "enable") await setUserActive(user.id, true);
      if (type === "logout") await forceUserLogout(user.id);
      if (type === "delete") await deleteUserAccount(user.id, password);

      toast.success("Done.");
      setAction(null);
      setExpandedId(null);
      reload();
    } catch (err) {
      setActionError(getFieldErrors(err).password || getErrorMessage(err));
    } finally {
      setWorking(false);
    }
  };

  const users = data?.users || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };
  const text = action ? actionText[action.type] : null;
  const deleteReady = action?.type !== "delete" || (password && typedEmail.trim().toLowerCase() === action.user.email);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="card flex items-start gap-3 p-4">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <p className="text-xs leading-relaxed text-ink-soft sm:text-sm">
          You can see accounts and counts only, never anyone&apos;s conversations, documents or
          memories. Every action here is written to the audit log. Administrator accounts can be
          changed only from the server.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-soft" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by name or email"
            aria-label="Search users"
            maxLength={100}
            className="w-full rounded-xl border border-line bg-surface py-2.5 pl-11 pr-4 text-sm text-ink outline-none placeholder:text-ink-soft/60 focus:border-brand focus:ring-2 focus:ring-brand/40"
          />
        </div>
        <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Filter by role" className={selectClass}>
          <option value="all">All roles</option>
          <option value="user">Users</option>
          <option value="admin">Admins</option>
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status" className={selectClass}>
          <option value="all">Any status</option>
          <option value="active">Active</option>
          <option value="disabled">Disabled</option>
        </select>
      </div>

      <FormAlert message={error} />

      {loading && !data ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2].map((item) => (
            <div key={item} className="card h-[84px] animate-pulse bg-surface-2" />
          ))}
        </div>
      ) : users.length === 0 && !error ? (
        <EmptyState icon={Search} title="No users found" description="Try a different search or filter." />
      ) : (
        <>
          <p className="text-sm text-ink-soft">{pagination.total} users</p>
          <ul className="space-y-3">
            {users.map((user) => {
              const manageable = user.role !== "admin";
              return (
                <li key={user.id} className="card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-medium text-ink">
                        <span className="break-words">{user.name}</span>
                        {user.role === "admin" && <span className="badge">Admin</span>}
                        {!user.isActive && (
                          <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-xs font-semibold text-rose-500">
                            Disabled
                          </span>
                        )}
                      </p>
                      <p className="break-all text-sm text-ink-soft">{user.email}</p>
                      <p className="mt-1 text-xs text-ink-soft">
                        Joined {formatRelative(user.createdAt)} •{" "}
                        {user.lastLoginAt ? `last login ${formatRelative(user.lastLoginAt)}` : "never logged in"}
                      </p>
                    </div>
                    <button type="button" onClick={() => toggleDetails(user)} className="btn btn-outline">
                      {expandedId === user.id ? "Hide details" : "Details"}
                    </button>
                  </div>

                  {expandedId === user.id && (
                    <div className="mt-4 border-t border-line pt-4">
                      {details?.loading ? (
                        <Loader2 className="h-5 w-5 animate-spin text-brand" />
                      ) : details?.error ? (
                        <p className="text-sm text-rose-500">{details.error}</p>
                      ) : (
                        details?.data && (
                          <>
                            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                              {Object.entries(details.data.usage).map(([key, value]) => (
                                <div key={key} className="rounded-xl bg-surface-2 px-3 py-2">
                                  <dt className="text-xs capitalize text-ink-soft">
                                    {key.replace(/([A-Z])/g, " $1").toLowerCase()}
                                  </dt>
                                  <dd className="text-lg font-semibold text-ink">{value}</dd>
                                </div>
                              ))}
                            </dl>
                            <p className="mt-3 text-xs text-ink-soft">
                              Connected platforms:{" "}
                              {details.data.platforms.length > 0
                                ? details.data.platforms.map((item) => item.platform).join(", ")
                                : "none"}
                            </p>
                          </>
                        )
                      )}

                      {manageable ? (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {user.isActive ? (
                            <button type="button" onClick={() => openAction("disable", user)} className="btn btn-outline">
                              <UserX className="h-4 w-4" />
                              Disable
                            </button>
                          ) : (
                            <button type="button" onClick={() => openAction("enable", user)} className="btn btn-outline">
                              <UserCheck className="h-4 w-4" />
                              Enable
                            </button>
                          )}
                          <button type="button" onClick={() => openAction("logout", user)} className="btn btn-outline">
                            <LogOut className="h-4 w-4" />
                            Sign out everywhere
                          </button>
                          <button
                            type="button"
                            onClick={() => openAction("delete", user)}
                            className="btn border-rose-500/40 text-rose-500 hover:bg-rose-500/10"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </button>
                        </div>
                      ) : (
                        <p className="mt-4 text-xs text-ink-soft">
                          Administrator accounts can only be changed from the server.
                        </p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}

      <Pagination page={pagination.page} totalPages={pagination.totalPages} onChange={setPage} disabled={loading} />

      <ConfirmDialog
        open={Boolean(action)}
        danger={action?.type === "delete" || action?.type === "disable"}
        title={text?.title || ""}
        description={text ? `${action.user.email}: ${text.text}` : ""}
        confirmLabel={text?.confirm || "Confirm"}
        loading={working}
        confirmDisabled={!deleteReady}
        onConfirm={runAction}
        onCancel={closeAction}
      >
        <FormAlert message={actionError} />
        {action?.type === "delete" && (
          <>
            <FormField
              id="delete-admin-password"
              type="password"
              label="Your admin password"
              icon={Lock}
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setActionError("");
              }}
              disabled={working}
            />
            <FormField
              id="delete-user-email"
              label={`Type ${action.user.email} to confirm`}
              autoComplete="off"
              value={typedEmail}
              onChange={(event) => setTypedEmail(event.target.value)}
              disabled={working}
            />
          </>
        )}
      </ConfirmDialog>
    </div>
  );
}