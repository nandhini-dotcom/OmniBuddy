import AiProviderSelect from "../../components/common/AiProviderSelect.jsx";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  Check,
  Info,
  Loader2,
  MessageSquare,
  MessageSquarePlus,
  Pencil,
  RefreshCw,
  Sparkles,
  Trash2,
  FileText,
  X,
} from "lucide-react";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import FormAlert from "../../components/common/FormAlert.jsx";
import ChatComposer from "../../components/chat/ChatComposer.jsx";
import MessageBubble from "../../components/chat/MessageBubble.jsx";
import TypingIndicator from "../../components/chat/TypingIndicator.jsx";
import useAuth from "../../hooks/useAuth.js";
import useToast from "../../hooks/useToast.js";
import {
  addMessage,
  createConversation,
  deleteConversation,
  getConversation,
  listMessages,
  regenerateReply,
  renameConversation,
} from "../../services/conversationService.js";
import { getHealth } from "../../services/healthService.js";
import { copyText } from "../../utils/clipboard.js";
import { getErrorMessage } from "../../utils/errors.js";
import { getFirstName } from "../../utils/user.js";

const PAGE_SIZE = 30;

const SUGGESTIONS = [
  "Explain Java in Tamil",
  "Translate 'Good morning, how are you?' into Tamil",
  "Give me a simple plan to learn React in 30 days",
  "எனக்கு ஒரு சிறிய கதை சொல்லுங்கள்",
];

const iconButton =
  "grid h-9 w-9 place-items-center rounded-lg text-ink-soft transition hover:bg-surface-2 hover:text-ink disabled:opacity-60";

export default function Chat() {
  const { id } = useParams(); // undefined on /dashboard/chat (a new chat)
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();

  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [loadingMore, setLoadingMore] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [pendingMessage, setPendingMessage] = useState(null);
  const [sendError, setSendError] = useState("");
  const [aiError, setAiError] = useState("");
  const [aiMode, setAiMode] = useState("");

  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState("");
  const [savingRename, setSavingRename] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const listRef = useRef(null);
  const stickToBottomRef = useRef(true);
  const skipLoadRef = useRef(null); // id of a chat we just created (already in memory)
  const draftConversationRef = useRef(null); // created, but its first message failed

  const busy = sending || regenerating;

  // Is the AI real or simulated?
  useEffect(() => {
    let cancelled = false;
    getHealth()
      .then((data) => {
        if (!cancelled) setAiMode(data?.ai?.mode || "");
      })
      .catch(() => {
        // The banner is optional. Ignore errors.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load the conversation when the URL changes
  useEffect(() => {
    setAiError("");
    setSendError("");
    setNotFound(false);
    setLoadError("");
    setEditing(false);
    stickToBottomRef.current = true;

    if (!id) {
      draftConversationRef.current = null;
      setConversation(null);
      setMessages([]);
      setHasMore(false);
      setNextCursor(null);
      setLoading(false);
      return undefined;
    }

    // We just created this chat and already hold its messages
    if (skipLoadRef.current === id) {
      skipLoadRef.current = null;
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setConversation(null);
    setMessages([]);

    Promise.all([getConversation(id), listMessages(id, { limit: PAGE_SIZE })])
      .then(([conversationData, messageData]) => {
        if (cancelled) return;
        setConversation(conversationData.conversation);
        setMessages(messageData.messages);
        setHasMore(messageData.hasMore);
        setNextCursor(messageData.nextCursor);
      })
      .catch((error) => {
        if (cancelled) return;
        if (error.response?.status === 404) setNotFound(true);
        else setLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Keep the newest message in view
  useEffect(() => {
    if (!stickToBottomRef.current) return;
    const element = listRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages, pendingMessage, sending, regenerating, aiError, loading]);

  const loadOlder = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    stickToBottomRef.current = false;
    try {
      const data = await listMessages(id, { before: nextCursor, limit: PAGE_SIZE });
      setMessages((current) => [...data.messages, ...current]);
      setHasMore(data.hasMore);
      setNextCursor(data.nextCursor);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoadingMore(false);
    }
  };

  const sendMessage = async (text) => {
    const content = text.trim();
    if (!content || busy) return;
    if (content.length > 10000) {
      setSendError("Message must be 10,000 characters or fewer.");
      return;
    }

    stickToBottomRef.current = true;
    setSending(true);
    setSendError("");
    setAiError("");
    setDraft("");
    setPendingMessage({
      id: "pending",
      role: "user",
      content,
      createdAt: new Date().toISOString(),
    });

    try {
      const startedNewChat = !id;
      let conversationId = id || draftConversationRef.current;

      if (!conversationId) {
        const created = await createConversation();
        conversationId = created.conversation.id;
        draftConversationRef.current = conversationId;
      }

      const data = await addMessage(conversationId, content);

      setConversation(data.conversation);
      setMessages((current) => [
        ...current,
        data.userMessage,
        ...(data.assistantMessage ? [data.assistantMessage] : []),
      ]);
      if (data.aiError) setAiError(data.aiError);

      if (startedNewChat) {
        draftConversationRef.current = null;
        skipLoadRef.current = conversationId;
        navigate(`/dashboard/chat/${conversationId}`, { replace: true });
      }
    } catch (error) {
      setSendError(getErrorMessage(error));
      setDraft((current) => current || content); // give the text back
    } finally {
      setSending(false);
      setPendingMessage(null);
    }
  };

  const handleRegenerate = async () => {
    if (!id || busy) return;

    stickToBottomRef.current = true;
    setRegenerating(true);
    setAiError("");

    try {
      const data = await regenerateReply(id);
      setConversation(data.conversation);

      if (data.assistantMessage) {
        setMessages((current) => {
          const last = current[current.length - 1];
          const base = last && last.role === "assistant" ? current.slice(0, -1) : current;
          return [...base, data.assistantMessage];
        });
      }
      if (data.aiError) setAiError(data.aiError);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setRegenerating(false);
    }
  };

  const handleCopy = async (text) => {
    const copied = await copyText(text);
    if (copied) toast.success("Copied to clipboard.");
    else toast.error("Could not copy. Select the text and copy it manually.");
  };

  const startRename = () => {
    setEditValue(conversation.title);
    setEditing(true);
  };

  const submitRename = async (event) => {
    event.preventDefault();
    const title = editValue.trim();

    if (!title) return toast.error("Title cannot be empty.");
    if (title.length > 100) return toast.error("Title must be 100 characters or fewer.");
    if (title === conversation.title) {
      setEditing(false);
      return undefined;
    }

    setSavingRename(true);
    try {
      const data = await renameConversation(id, title);
      setConversation(data.conversation);
      setEditing(false);
      toast.success("Conversation renamed.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingRename(false);
    }
    return undefined;
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteConversation(id);
      toast.success("Conversation deleted.");
      setDeleteOpen(false);
      navigate("/dashboard/chat", { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  if (notFound) {
    return (
      <div className="mx-auto max-w-3xl">
        <EmptyState
          icon={MessageSquare}
          title="Conversation not found"
          description="It may have been deleted, or it does not belong to your account."
          action={
            <Link to="/dashboard/chat" className="btn btn-primary">
              <MessageSquarePlus className="h-4 w-4" />
              Start a new chat
            </Link>
          }
        />
      </div>
    );
  }

  const lastMessage = messages[messages.length - 1];
  const showWelcome = !loading && messages.length === 0 && !pendingMessage && !id;
  const showEmptyChat = !loading && messages.length === 0 && !pendingMessage && Boolean(id);

  return (
    <div className="mx-auto flex h-[calc(100dvh_-_7rem)] min-h-[28rem] max-w-3xl flex-col">
      {/* Header */}
      <div className="mb-3 flex shrink-0 items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          {editing ? (
            <form onSubmit={submitRename} className="flex items-center gap-2">
              <input
                autoFocus
                value={editValue}
                maxLength={100}
                onChange={(event) => setEditValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape" && !savingRename) setEditing(false);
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
                onClick={() => setEditing(false)}
                disabled={savingRename}
                aria-label="Cancel rename"
                className={iconButton}
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <h2 className="truncate text-lg font-bold text-ink">
              {conversation ? conversation.title : "New chat"}
            </h2>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
                    <AiProviderSelect className="mr-1" />
          {conversation && !editing && (
            <>
              <button
                type="button"
                onClick={startRename}
                disabled={busy}
                aria-label="Rename conversation"
                className={iconButton}
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                disabled={busy}
                aria-label="Delete conversation"
                className={`${iconButton} hover:text-rose-500`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
          <Link to="/dashboard/chat" className="btn btn-outline">
            <MessageSquarePlus className="h-4 w-4" />
            <span className="hidden sm:inline">New chat</span>
          </Link>
        </div>
      </div>

      {aiMode === "mock" && (
        <div className="card mb-3 flex shrink-0 items-start gap-3 p-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <p className="text-xs leading-relaxed text-ink-soft sm:text-sm">
            <span className="font-semibold text-ink">Development mode.</span> Replies are
            simulated because no AI provider is connected yet. Set{" "}
            <code className="rounded bg-surface-2 px-1">AI_PROVIDER</code> in{" "}
            <code className="rounded bg-surface-2 px-1">server/.env</code> to use a real model.
          </p>
        </div>
      )}
            {conversation?.document && (
        <div className="card mb-3 flex shrink-0 items-center gap-3 p-3">
          <FileText className="h-5 w-5 shrink-0 text-brand" />
          <p className="min-w-0 truncate text-sm text-ink-soft">
            Chatting about{" "}
            <span className="font-semibold text-ink">{conversation.document.name}</span>
          </p>
        </div>
      )}
      {loadError && (
        <div className="mb-3 shrink-0">
          <FormAlert message={loadError} />
        </div>
      )}

      {/* Messages and composer */}
      <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
        <div
          ref={listRef}
          className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5"
          aria-live="polite"
        >
          {loading ? (
            <div className="grid h-full min-h-[10rem] place-items-center text-ink-soft">
              <Loader2 className="h-6 w-6 animate-spin text-brand" />
            </div>
          ) : (
            <>
              {hasMore && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={loadOlder}
                    disabled={loadingMore}
                    className="btn btn-outline"
                  >
                    {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                    Load older messages
                  </button>
                </div>
              )}

              {showWelcome && (
                <div className="grid place-items-center px-2 py-8 text-center">
                  <span className="grid h-14 w-14 place-items-center rounded-2xl bg-linear-to-br from-indigo-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/30">
                    <Sparkles className="h-7 w-7" />
                  </span>
                  <h3 className="mt-5 text-xl font-bold text-ink">
                    Hi {getFirstName(user.name)}, how can I help?
                  </h3>
                  <p className="mt-1 text-sm text-ink-soft">
                    Ask in Tamil, English or any language you like.
                  </p>
                  <div className="mt-6 grid w-full max-w-xl gap-2 sm:grid-cols-2">
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => setDraft(suggestion)}
                        className="rounded-xl border border-line bg-surface px-4 py-3 text-left text-sm text-ink transition hover:bg-surface-2"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {showEmptyChat && (
                <p className="py-10 text-center text-sm text-ink-soft">
                  No messages yet. Write the first one below.
                </p>
              )}

              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  showRegenerate={
                    !busy &&
                    !aiError &&
                    message.role === "assistant" &&
                    lastMessage &&
                    message.id === lastMessage.id
                  }
                  onCopy={handleCopy}
                  onRegenerate={handleRegenerate}
                />
              ))}

              {pendingMessage && <MessageBubble message={pendingMessage} />}

              {busy && <TypingIndicator />}
                            {!busy && !aiError && !loading && id && lastMessage && lastMessage.role === "user" && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm text-ink-soft">
                  <span>This message has no answer yet.</span>
                  <button type="button" onClick={handleRegenerate} className="btn btn-outline">
                    <RefreshCw className="h-4 w-4" />
                    Get an answer
                  </button>
                </div>
              )}

              {aiError && !busy && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-500"
                >
                  <span className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    {aiError}
                  </span>
                  {id && (
                    <button type="button" onClick={handleRegenerate} className="btn btn-outline">
                      <RefreshCw className="h-4 w-4" />
                      Try again
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <ChatComposer
          value={draft}
          onChange={(value) => {
            setDraft(value);
            setSendError("");
          }}
          onSend={() => sendMessage(draft)}
          loading={loading}
          busy={busy}
          error={sendError}
        />
      </div>

      <ConfirmDialog
        open={deleteOpen}
        danger
        title="Delete this conversation?"
        description={
          conversation
            ? `"${conversation.title}" and all of its messages will be permanently deleted.`
            : ""
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}