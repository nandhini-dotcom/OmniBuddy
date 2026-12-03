import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Loader2, MessageSquare, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import FormAlert from "../../components/common/FormAlert.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import useToast from "../../hooks/useToast.js";
import {
  createConversation,
  deleteConversation,
  listConversations,
  renameConversation,
} from "../../services/conversationService.js";
import { formatRelative } from "../../utils/dates.js";
import { getErrorMessage } from "../../utils/errors.js";

const PAGE_SIZE = 10;

const iconButton =
  "grid h-9 w-9 place-items-center rounded-lg text-ink-soft transition hover:bg-surface-2 hover:text-ink disabled:opacity-60";

export default function ChatHistory() {
  const toast = useToast();
  const navigate = useNavigate();

  const [conversations, setConversations] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [savingRename, setSavingRename] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Wait until the person stops typing before searching
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load the current page
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    listConversations({ page, limit: PAGE_SIZE, search })
      .then((data) => {
        if (cancelled) return;
        setConversations(data.conversations);
        setPagination(data.pagination);
        // If the last item on a page was deleted, go back one page
        if (data.conversations.length === 0 && page > 1) {
          setPage((current) => Math.max(1, current - 1));
        }
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, search, reloadKey]);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const data = await createConversation();
      navigate(`/dashboard/history/${data.conversation.id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setCreating(false);
    }
  };

  const startRename = (conversation) => {
    setEditingId(conversation.id);
    setEditValue(conversation.title);
  };

  const cancelRename = () => {
    if (savingRename) return;
    setEditingId(null);
    setEditValue("");
  };

  const submitRename = async (event) => {
    event.preventDefault();
    const title = editValue.trim();

    if (!title) return toast.error("Title cannot be empty.");
    if (title.length > 100) return toast.error("Title must be 100 characters or fewer.");

    const current = conversations.find((item) => item.id === editingId);
    if (current && current.title === title) {
      setEditingId(null);
      return undefined;
    }

    setSavingRename(true);
    try {
      const data = await renameConversation(editingId, title);
      setConversations((items) =>
        items.map((item) => (item.id === editingId ? data.conversation : item))
      );
      setEditingId(null);
      toast.success("Conversation renamed.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingRename(false);
    }
    return undefined;
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteConversation(deleteTarget.id);
      toast.success("Conversation deleted.");
      setDeleteTarget(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const isSearching = search.length > 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-ink">Your conversations</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Everything here is private to your account.
          </p>
        </div>
        <button type="button" onClick={handleCreate} disabled={creating} className="btn btn-primary">
          {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          New conversation
        </button>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-soft" />
        <input
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search conversations by title"
          aria-label="Search conversations"
          maxLength={100}
          className="w-full rounded-xl border border-line bg-surface py-2.5 pl-11 pr-4 text-sm text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-brand focus:ring-2 focus:ring-brand/40"
        />
      </div>

      <FormAlert message={error} />

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="card h-[76px] animate-pulse bg-surface-2" />
          ))}
        </div>
      ) : conversations.length === 0 && !error ? (
        <EmptyState
          icon={MessageSquare}
          title={isSearching ? "No conversations found" : "No conversations yet"}
          description={
            isSearching
              ? "Try a different word, or clear the search box."
              : "Start your first conversation. It will be saved here."
          }
          action={
            !isSearching && (
              <button type="button" onClick={handleCreate} disabled={creating} className="btn btn-primary">
                <Plus className="h-4 w-4" />
                New conversation
              </button>
            )
          }
        />
      ) : (
        <ul className="space-y-3">
          {conversations.map((conversation) => (
            <li key={conversation.id} className="card flex items-center gap-2 p-3 sm:p-4">
              {editingId === conversation.id ? (
                <form onSubmit={submitRename} className="flex flex-1 items-center gap-2">
                  <input
                    autoFocus
                    value={editValue}
                    maxLength={100}
                    onChange={(event) => setEditValue(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") cancelRename();
                    }}
                    aria-label="Conversation title"
                    className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/40"
                  />
                  <button type="submit" disabled={savingRename} aria-label="Save title" className={iconButton}>
                    {savingRename ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="h-4 w-4 text-emerald-500" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={cancelRename}
                    disabled={savingRename}
                    aria-label="Cancel rename"
                    className={iconButton}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <>
                  <Link
                    to={`/dashboard/history/${conversation.id}`}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                      <MessageSquare className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-ink">
                        {conversation.title}
                      </span>
                      <span className="block truncate text-xs text-ink-soft">
                        {conversation.messageCount}{" "}
                        {conversation.messageCount === 1 ? "message" : "messages"} •{" "}
                        {formatRelative(conversation.lastMessageAt)} • {conversation.platform}
                      </span>
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => startRename(conversation)}
                    aria-label={`Rename ${conversation.title}`}
                    className={iconButton}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(conversation)}
                    aria-label={`Delete ${conversation.title}`}
                    className={`${iconButton} hover:text-rose-500`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onChange={setPage}
        disabled={loading}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        danger
        title="Delete this conversation?"
        description={
          deleteTarget
            ? `"${deleteTarget.title}" and all of its messages will be permanently deleted.`
            : ""
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}