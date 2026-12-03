import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Info, Loader2, MessageSquare, Send } from "lucide-react";
import EmptyState from "../../components/common/EmptyState.jsx";
import FormAlert from "../../components/common/FormAlert.jsx";
import useToast from "../../hooks/useToast.js";
import {
  addMessage,
  getConversation,
  listMessages,
} from "../../services/conversationService.js";
import { formatTime } from "../../utils/dates.js";
import { getErrorMessage } from "../../utils/errors.js";

const PAGE_SIZE = 30;

export default function ConversationView() {
  const { id } = useParams();
  const toast = useToast();

  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const listRef = useRef(null);
  const scrollToBottomRef = useRef(false);

  // Load the conversation and its newest messages
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setNotFound(false);
    setConversation(null);
    setMessages([]);

    Promise.all([getConversation(id), listMessages(id, { limit: PAGE_SIZE })])
      .then(([conversationData, messageData]) => {
        if (cancelled) return;
        setConversation(conversationData.conversation);
        setMessages(messageData.messages);
        setHasMore(messageData.hasMore);
        setNextCursor(messageData.nextCursor);
        scrollToBottomRef.current = true;
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.response?.status === 404) setNotFound(true);
        else setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Scroll to the newest message after loading or sending (not when loading older ones)
  useEffect(() => {
    if (loading || !scrollToBottomRef.current) return;
    const element = listRef.current;
    if (element) {
      element.scrollTop = element.scrollHeight;
      scrollToBottomRef.current = false;
    }
  }, [messages, loading]);

  const loadOlder = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const data = await listMessages(id, { before: nextCursor, limit: PAGE_SIZE });
      setMessages((current) => [...data.messages, ...current]);
      setHasMore(data.hasMore);
      setNextCursor(data.nextCursor);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingMore(false);
    }
  };

  const handleSend = async (event) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;
    if (content.length > 10000) {
      setSendError("Message must be 10,000 characters or fewer.");
      return;
    }

    setSending(true);
    setSendError("");

    try {
      const data = await addMessage(id, content);
      scrollToBottomRef.current = true;
      setMessages((current) => [...current, data.message]);
      setConversation(data.conversation);
      setDraft("");
    } catch (err) {
      setSendError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (event) => {
    // Ctrl+Enter (or Cmd+Enter) sends the message
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) handleSend(event);
  };

  if (notFound) {
    return (
      <div className="mx-auto max-w-3xl">
        <EmptyState
          icon={MessageSquare}
          title="Conversation not found"
          description="It may have been deleted, or it does not belong to your account."
          action={
            <Link to="/dashboard/history" className="btn btn-primary">
              <ArrowLeft className="h-4 w-4" />
              Back to history
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center gap-3">
        <Link
          to="/dashboard/history"
          aria-label="Back to history"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-surface text-ink-soft transition hover:bg-surface-2 hover:text-ink"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="min-w-0">
          <h2 className="truncate text-xl font-bold text-ink">
            {conversation ? conversation.title : "Loading..."}
          </h2>
          {conversation && (
            <p className="text-xs text-ink-soft">
              {conversation.messageCount}{" "}
              {conversation.messageCount === 1 ? "message" : "messages"}
            </p>
          )}
        </div>
      </div>

      <div className="card flex items-start gap-3 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <p className="text-sm leading-relaxed text-ink-soft">
          <span className="font-semibold text-ink">Storage preview.</span> Messages you send
          here are saved to your database. The AI starts replying in Phase 5.
        </p>
      </div>

      <FormAlert message={error} />

      <div className="card flex flex-col overflow-hidden">
        <div
          ref={listRef}
          className="max-h-[55vh] min-h-[40vh] space-y-3 overflow-y-auto p-4 sm:p-5"
          aria-live="polite"
        >
          {loading ? (
            <div className="grid min-h-[30vh] place-items-center text-ink-soft">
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

              {messages.length === 0 ? (
                <p className="py-10 text-center text-sm text-ink-soft">
                  No messages yet. Write the first one below.
                </p>
              ) : (
                messages.map((message) => {
                  const isUser = message.role === "user";
                  return (
                    <div key={message.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          isUser
                            ? "rounded-br-md bg-linear-to-br from-indigo-500 to-purple-500 text-white"
                            : "rounded-bl-md bg-surface-2 text-ink"
                        }`}
                      >
                        <p className="whitespace-pre-wrap wrap-break-word">{message.content}</p>
                        <p className={`mt-1 text-[11px] ${isUser ? "text-white/70" : "text-ink-soft"}`}>
                          {formatTime(message.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </>
          )}
        </div>

        <form onSubmit={handleSend} className="border-t border-line p-3 sm:p-4">
          {sendError && <p className="mb-2 text-xs font-medium text-rose-500">{sendError}</p>}
          <div className="flex items-end gap-2">
            <textarea
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setSendError("");
              }}
              onKeyDown={handleKeyDown}
              rows={2}
              maxLength={10000}
              placeholder="Write a message (Ctrl+Enter to send)"
              aria-label="Message"
              disabled={loading || sending}
              className="min-h-[44px] flex-1 resize-none rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-brand focus:ring-2 focus:ring-brand/40 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || sending || !draft.trim()}
              aria-label="Send message"
              className="btn btn-primary h-11"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}