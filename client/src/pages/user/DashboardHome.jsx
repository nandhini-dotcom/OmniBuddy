import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Camera,
  Globe,
  MessageCircle,
  Send,
  ShieldCheck,
} from "lucide-react";
import useAuth from "../../hooks/useAuth.js";
import { listPlatforms } from "../../services/platformService.js";
import { flatNavItems } from "../../utils/navigation.js";
import { getFirstName } from "../../utils/user.js";

const quickPaths = [
  "/dashboard/chat",
  "/dashboard/documents",
  "/dashboard/translate",
  "/dashboard/reminders",
];
const quickActions = flatNavItems.filter((item) => quickPaths.includes(item.to));

const TONE_STYLES = {
  success: "bg-emerald-500/10 text-emerald-500",
  info: "bg-brand/10 text-brand",
  warning: "bg-amber-500/10 text-amber-500",
  muted: "bg-surface text-ink-soft",
};

// Works out what the Telegram row should say, from the real status on the server
const describeTelegram = ({ loaded, failed, telegram }) => {
  if (!loaded) {
    return { label: "Checking...", tone: "muted", note: "" };
  }
  if (failed || !telegram) {
    return {
      label: "Check Platforms",
      tone: "muted",
      note: "Could not check Telegram right now. Open the Platforms page to connect it.",
      actionLabel: "Open Platforms",
    };
  }
  if (!telegram.available) {
    return {
      label: "Not set up",
      tone: "warning",
      note: "The server owner has not added a Telegram bot yet.",
    };
  }
  if (telegram.status === "connected") {
    return {
      label: "Connected",
      tone: "success",
      note: telegram.botUsername
        ? `Open @${telegram.botUsername} in Telegram and send a message.`
        : "Open Telegram and send a message.",
      actionLabel: "Manage",
    };
  }
  if (telegram.status === "pending") {
    return {
      label: "Waiting for you",
      tone: "info",
      note: "Almost done: in Telegram, open the OmniBuddy chat and press Start.",
      actionLabel: "Continue",
    };
  }
  return {
    label: "Available",
    tone: "info",
    note: "note: First log in to Telegram (in the app, or in Chrome at web.telegram.org). Then connect OmniBuddy's Telegram here and press Start.",
    actionLabel: "Connect Telegram",
  };
};

function ChannelRow({ icon: Icon, name, label, tone, note, actionLabel }) {
  return (
    <li className="rounded-xl bg-surface-2 px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-3 text-sm font-medium text-ink">
          <Icon className="h-4 w-4 shrink-0 text-brand" />
          {name}
        </span>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${TONE_STYLES[tone]}`}
        >
          {label}
        </span>
      </div>

      {note && <p className="mt-1.5 pl-7 text-xs leading-relaxed text-ink-soft">{note}</p>}

      {actionLabel && (
        <Link
          to="/dashboard/platforms"
          className="mt-2 ml-7 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline"
        >
          {actionLabel}
          <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </li>
  );
}

export default function DashboardHome() {
  const { user } = useAuth();

  const [telegram, setTelegram] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    listPlatforms()
      .then((data) => {
        if (!cancelled) setTelegram(data.platforms.find((item) => item.id === "telegram") || null);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const joined = new Date(user.createdAt).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const details = [
    { label: "Name", value: user.name },
    { label: "Email", value: user.email },
    { label: "Account type", value: user.role === "admin" ? "Administrator" : "Standard user" },
    { label: "Member since", value: joined },
  ];

  const telegramRow = describeTelegram({ loaded, failed, telegram });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Hello, <span className="gradient-text">{getFirstName(user.name)}</span>
        </h2>
        <p className="mt-1 text-ink-soft">Your assistant, your chats, all in one place.</p>
      </div>

      <section>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-ink-soft">
          Quick actions
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map(({ to, label, description, icon: Icon }) => (
            <Link key={to} to={to} className="card group p-5 transition hover:-translate-y-1">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-linear-to-br from-indigo-500 to-fuchsia-500 text-white">
                <Icon className="h-5 w-5" />
              </span>
              <h4 className="mt-4 font-semibold text-ink">{label}</h4>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">{description}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand">
                Open
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-500" />
            <h3 className="font-semibold text-ink">Your account</h3>
          </div>
          <dl className="mt-4 divide-y divide-line">
            {details.map(({ label, value }) => (
              <div key={label} className="flex items-center justify-between gap-4 py-3 text-sm">
                <dt className="text-ink-soft">{label}</dt>
                <dd className="truncate text-right font-medium text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="card p-5 sm:p-6">
          <h3 className="font-semibold text-ink">Channels</h3>
          <p className="mt-1 text-sm text-ink-soft">
            Chat with the same OmniBuddy from other apps. Connect an app first, then start
            chatting.
          </p>

          <ul className="mt-4 space-y-3">
            <ChannelRow icon={Globe} name="Website" label="You are here" tone="success" />
            <ChannelRow icon={Send} name="Telegram" {...telegramRow} />
            <ChannelRow
              icon={MessageCircle}
              name="WhatsApp"
              label="Not available"
              tone="muted"
              note="WhatsApp's business rules do not allow general-purpose AI assistants like OmniBuddy."
            />
            <ChannelRow
              icon={Camera}
              name="Instagram"
              label="Not available"
              tone="muted"
              note="Not built yet. It may be added in a later version."
            />
          </ul>
        </section>
      </div>
    </div>
  );
}