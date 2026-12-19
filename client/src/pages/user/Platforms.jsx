import { useCallback, useEffect, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Copy,
  ExternalLink,
  Info,
  Loader2,
  MessageCircle,
  Send,
} from "lucide-react";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import FormAlert from "../../components/common/FormAlert.jsx";
import useToast from "../../hooks/useToast.js";
import {
  disconnectTelegram,
  listPlatforms,
  startTelegramLink,
} from "../../services/platformService.js";
import { copyText } from "../../utils/clipboard.js";
import { getErrorMessage } from "../../utils/errors.js";

const POLL_MS = 3000;

const formatCountdown = (milliseconds) => {
  const total = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
};

export default function Platforms() {
  const toast = useToast();

  const [platforms, setPlatforms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [link, setLink] = useState(null); // { code, displayCode, deepLink, expiresAt }
  const [linking, setLinking] = useState(false);
  const [now, setNow] = useState(Date.now());

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  const refresh = useCallback(async () => {
    const data = await listPlatforms();
    setPlatforms(data.platforms);
    return data.platforms;
  }, []);

  useEffect(() => {
    let cancelled = false;
    refresh()
      .catch((error) => {
        if (!cancelled) setLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  // While a code is showing: tick the countdown and check if Telegram got connected
  useEffect(() => {
    if (!link) return undefined;

    const tick = setInterval(() => setNow(Date.now()), 1000);
    const poll = setInterval(async () => {
      try {
        const list = await refresh();
        const telegram = list.find((item) => item.id === "telegram");
        if (telegram?.status === "connected") {
          setLink(null);
          toast.success("Telegram is connected.");
        }
      } catch {
        // A failed check is not a problem. It tries again.
      }
    }, POLL_MS);

    return () => {
      clearInterval(tick);
      clearInterval(poll);
    };
  }, [link, refresh, toast]);

  const telegram = platforms.find((item) => item.id === "telegram");
  const others = platforms.filter((item) => item.id !== "telegram");

  const expired = link ? now >= new Date(link.expiresAt).getTime() : false;

  const handleConnect = async () => {
    setLinking(true);
    try {
      const data = await startTelegramLink();
      setLink(data);
      setNow(Date.now());
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLinking(false);
    }
  };

  const handleCopy = async () => {
    const copied = await copyText(`/link ${link.code}`);
    if (copied) toast.success("Copied. Paste it into the Telegram chat.");
    else toast.error("Could not copy. Type the command by hand.");
  };

  const confirmDisconnect = async () => {
    setDisconnecting(true);
    try {
      await disconnectTelegram();
      await refresh();
      setConfirmOpen(false);
      setLink(null);
      toast.success("Telegram disconnected.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDisconnecting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-ink">Connected platforms</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Chat with the same OmniBuddy from your messaging apps. Each app account is linked to
          your account only when you choose, and never merged automatically.
        </p>
      </div>

      <FormAlert message={loadError} />

      {loading ? (
        <div className="card h-40 animate-pulse bg-surface-2" aria-busy="true" />
      ) : (
        telegram && (
          <section className="card p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                  <Send className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-semibold text-ink">Telegram</h3>
                  <p className="mt-0.5 text-sm text-ink-soft">
                    {telegram.status === "connected"
                      ? `Connected${telegram.displayName ? ` as ${telegram.displayName}` : ""}`
                      : "Chat with OmniBuddy through a Telegram bot."}
                  </p>
                </div>
              </div>

              {telegram.status === "connected" && (
                <span className="badge shrink-0 text-emerald-500">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Connected
                </span>
              )}
            </div>

            {!telegram.available ? (
              <div className="mt-4 flex items-start gap-3 rounded-xl bg-surface-2 p-4">
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                <p className="text-sm leading-relaxed text-ink-soft">
                  <span className="font-semibold text-ink">Telegram is not set up on this server yet.</span>{" "}
                  The server owner creates a bot with @BotFather and puts its token in{" "}
                  <code className="rounded bg-page px-1">TELEGRAM_BOT_TOKEN</code> in{" "}
                  <code className="rounded bg-page px-1">server/.env</code>, then restarts the server.
                </p>
              </div>
            ) : telegram.status === "connected" ? (
              <div className="mt-4 space-y-3">
                <p className="text-sm text-ink-soft">
                  Open <span className="font-medium text-ink">@{telegram.botUsername}</span> in
                  Telegram and send a message. Your Telegram chats appear in your Chat History.
                </p>
                <button type="button" onClick={() => setConfirmOpen(true)} className="btn btn-outline">
                  Disconnect
                </button>
              </div>
            ) : link && !expired ? (
              <div className="mt-4 space-y-4">
                <div className="rounded-xl bg-surface-2 p-4 text-center">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
                    Your one-time code
                  </p>
                  <p className="mt-1 font-mono text-3xl font-bold tracking-widest text-ink">
                    {link.displayCode}
                  </p>
                  <p className="mt-1 text-xs text-ink-soft">
                    Expires in {formatCountdown(new Date(link.expiresAt).getTime() - now)}
                  </p>
                </div>

                <ol className="list-decimal space-y-2 pl-5 text-sm text-ink-soft">
                  <li>
                    <span className="font-medium text-ink">Log in to Telegram first.</span> Use the
                    Telegram app, or open{" "}
                    <span className="font-medium text-ink">web.telegram.org</span> in Chrome and log
                    in with your phone number.
                  </li>
                  <li>
                    Click <span className="font-medium text-ink">Open Telegram</span> below. A new
                    tab opens. Choose <span className="font-medium text-ink">Open in Web</span> (or
                    open it in the Telegram app).
                  </li>
                  <li>
                    In the OmniBuddy chat, press{" "}
                    <span className="font-medium text-ink">Start</span>.
                  </li>
                  <li>
                    If Start does not appear, send the bot this message yourself:{" "}
                    <code className="rounded bg-surface-2 px-1">/link {link.code}</code>
                  </li>
                  <li>This page updates by itself when you are connected.</li>
                </ol>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <a href={link.deepLink} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                    <ExternalLink className="h-4 w-4" />
                    Open Telegram
                  </a>
                  <button type="button" onClick={handleCopy} className="btn btn-outline">
                    <Copy className="h-4 w-4" />
                    Copy command
                  </button>
                  <button type="button" onClick={() => setLink(null)} className="btn btn-ghost">
                    Cancel
                  </button>
                </div>

                <p className="text-xs leading-relaxed text-ink-soft">
                  The Telegram page may show slightly different buttons. Choose the one that opens
                  Telegram Web or your Telegram app, then press Start.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="flex items-start gap-3 rounded-xl bg-surface-2 p-4">
                  <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                  <div className="text-sm leading-relaxed text-ink-soft">
                    <p className="font-semibold text-ink">Before you start</p>
                    <p className="mt-1">
                      First <span className="font-medium text-ink">log in to Telegram</span>: open
                      the Telegram app, or open{" "}
                      <span className="font-medium text-ink">web.telegram.org</span> in Chrome and
                      log in. Then click Connect Telegram below, and OmniBuddy&apos;s Telegram chat
                      will open with a <span className="font-medium text-ink">Start</span> button.
                    </p>
                  </div>
                </div>

                {expired && (
                  <p className="text-sm font-medium text-amber-500">
                    That code expired. Create a new one.
                  </p>
                )}
                <button type="button" onClick={handleConnect} disabled={linking} className="btn btn-primary">
                  {linking && <Loader2 className="h-4 w-4 animate-spin" />}
                  Connect Telegram
                </button>
              </div>
            )}
          </section>
        )
      )}

      {others.map((platform) => {
        const Icon = platform.id === "whatsapp" ? MessageCircle : Camera;
        return (
          <section key={platform.id} className="card flex items-center justify-between gap-3 p-5 opacity-80">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface-2 text-ink-soft">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-semibold text-ink">{platform.name}</h3>
                <p className="text-sm text-ink-soft">{platform.note}</p>
              </div>
            </div>
            <span className="badge shrink-0">Not available</span>
          </section>
        );
      })}

      <ConfirmDialog
        open={confirmOpen}
        danger
        title="Disconnect Telegram?"
        description="OmniBuddy will stop answering in Telegram. Your earlier conversations stay in your history. You can connect again at any time."
        confirmLabel="Disconnect"
        loading={disconnecting}
        onConfirm={confirmDisconnect}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}