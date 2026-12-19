import { Link } from "react-router-dom";
import {
  ArrowRight,
  BellRing,
  Brain,
  Check,
  FileText,
  Globe,
  Image as ImageIcon,
  Languages,
  Lock,
  MessageSquare,
  Plug,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";

const features = [
  {
    icon: MessageSquare,
    title: "Smart AI chat",
    text: "Natural conversations in Tamil, English and more, with context that carries across your messages.",
  },
  {
    icon: FileText,
    title: "Document assistant",
    text: "Upload a document, get a summary, and ask questions about what is inside it.",
  },
  {
    icon: ImageIcon,
    title: "Image understanding",
    text: "Share an image and ask what it shows. Get clear descriptions and explanations.",
  },
  {
    icon: Languages,
    title: "Instant translation",
    text: "Translate between Tamil, English and other languages in a few taps.",
  },
  {
    icon: BellRing,
    title: "Reminders",
    text: "Create reminders with the correct timezone and see what is coming up next.",
  },
  {
    icon: Brain,
    title: "Private memory",
    text: "Save only what you approve. View or delete your memories whenever you want.",
  },
];

const channels = [
  { icon: Globe, name: "Website", note: "Web app" },
  { icon: Send, name: "Telegram", note: "Bot API" },
];

const steps = [
  {
    icon: UserPlus,
    title: "Create your account",
    text: "Sign up once. Your chats and settings stay private to you.",
  },
  {
    icon: Plug,
    title: "Connect your channels",
    text: "Link Telegram when you want to chat from your phone.",
  },
  {
    icon: Sparkles,
    title: "Chat from anywhere",
    text: "The same assistant answers on every channel, powered by one central backend.",
  },
];

const privacyPoints = [
  "Separate chat history for every user",
  "Memory is saved only with your approval",
  "Admins have no automatic access to private chats",
  "API keys and secrets never reach your browser",
];

function SectionHeading({ eyebrow, title, text }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <span className="badge">{eyebrow}</span>
      <h2 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h2>
      {text && <p className="mt-3 text-base leading-relaxed text-ink-soft">{text}</p>}
    </div>
  );
}

function ChatPreview() {
  return (
    <div className="card mx-auto w-full max-w-md p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-linear-to-br from-indigo-500 to-fuchsia-500">
            <Sparkles className="h-4 w-4 text-white" />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">OmniBuddy</p>
            <p className="text-xs text-ink-soft">Sample conversation</p>
          </div>
        </div>
        <span className="badge">Preview</span>
      </div>

      <div className="space-y-3 text-sm">
        <div className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-md bg-linear-to-br from-indigo-500 to-purple-500 px-4 py-2.5 text-white">
          Explain Java in Tamil
        </div>
        <div className="w-fit max-w-[90%] rounded-2xl rounded-bl-md bg-surface-2 px-4 py-2.5 leading-relaxed text-ink">
          ஜாவா ஒரு பிரபலமான நிரலாக்க மொழி. இது இணையம், மொபைல் ஆப்ஸ் மற்றும் பலவற்றில்
          பயன்படுத்தப்படுகிறது.
        </div>
        <div className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-md bg-linear-to-br from-indigo-500 to-purple-500 px-4 py-2.5 text-white">
          Now give me one simple example
        </div>
        <div className="flex w-fit items-center gap-1.5 rounded-2xl rounded-bl-md bg-surface-2 px-4 py-3">
          <span className="h-2 w-2 animate-pulse rounded-full bg-ink-soft" />
          <span className="h-2 w-2 animate-pulse rounded-full bg-ink-soft [animation-delay:150ms]" />
          <span className="h-2 w-2 animate-pulse rounded-full bg-ink-soft [animation-delay:300ms]" />
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  return (
    <>
      {/* HERO */}
      <section className="hero-bg">
        <div className="container-page grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-2 lg:py-28">
          <div className="animate-fade-up text-center lg:text-left">
            <span className="badge">
              <Sparkles className="h-3.5 w-3.5" />
              One assistant, many places
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Your AI buddy for the <span className="gradient-text">web</span>{" "}
              and Telegram
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg lg:mx-0">
              Chat, translate, summarize documents and set reminders in Tamil, English and more.
              One central assistant that knows you, wherever you message it.
            </p>

            <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <Link to="/register" className="btn btn-primary btn-lg">
                Get started free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/features" className="btn btn-outline btn-lg">
                See features
              </Link>
            </div>

            <ul className="mt-8 flex flex-col items-center gap-2 text-sm text-ink-soft sm:flex-row sm:justify-center sm:gap-6 lg:justify-start">
              {["Tamil and English", "Private chat history", "One central AI backend"].map(
                (item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-emerald-500" />
                    {item}
                  </li>
                )
              )}
            </ul>
          </div>

          <div className="animate-fade-up [animation-delay:150ms]">
            <ChatPreview />
          </div>
        </div>
      </section>

      {/* CHANNELS */}
      <section className="container-page py-12">
        <p className="text-center text-sm font-medium text-ink-soft">
          Built to meet you where you already chat
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          {channels.map(({ icon: Icon, name, note }) => (
            <div key={name} className="card flex items-center gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{name}</p>
                <p className="truncate text-xs text-ink-soft">{note}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mx-auto mt-4 max-w-2xl text-center text-xs leading-relaxed text-ink-soft">
          Telegram is available now. Other platforms depend on their own rules for AI assistants.
        </p>
      </section>

      {/* FEATURES */}
      <section className="container-page py-16 sm:py-20">
        <SectionHeading
          eyebrow="Features"
          title="Everything you need in one assistant"
          text="One place for conversations, documents, images, translation, reminders and memory."
        />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-6 transition hover:-translate-y-1">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-linear-to-br from-indigo-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/25">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-ink">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-surface-2/60 py-16 sm:py-20">
        <div className="container-page">
          <SectionHeading eyebrow="How it works" title="Up and running in three steps" />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map(({ icon: Icon, title, text }, index) => (
              <div key={title} className="card p-6">
                <div className="flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand/10 text-brand">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-3xl font-extrabold text-ink-soft/30">0{index + 1}</span>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRIVACY */}
      <section className="container-page py-16 sm:py-20">
        <div className="card grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-2">
          <div>
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand/10 text-brand">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-ink">Private by design</h2>
            <p className="mt-3 leading-relaxed text-ink-soft">
              Your conversations belong to you. OmniBuddy keeps every user&apos;s history and
              personal settings separate, on every platform.
            </p>
          </div>
          <ul className="space-y-3">
            {privacyPoints.map((point) => (
              <li
                key={point}
                className="flex items-center gap-3 rounded-xl bg-surface-2 px-4 py-3 text-sm font-medium text-ink"
              >
                <Lock className="h-4 w-4 shrink-0 text-brand" />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FINAL CALL TO ACTION */}
      <section className="container-page pb-20">
        <div className="rounded-3xl bg-linear-to-br from-indigo-600 via-purple-600 to-fuchsia-600 px-6 py-12 text-center shadow-2xl shadow-indigo-500/20 sm:px-12 sm:py-16">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Meet your new AI buddy
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-white/80">
            Create a free account and start chatting in Tamil, English or any language you like.
          </p>
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link
              to="/register"
              className="btn btn-lg bg-white text-indigo-700 hover:bg-indigo-50"
            >
              Create free account
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/pricing"
              className="btn btn-lg border-white/40 text-white hover:bg-white/10"
            >
              View pricing
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}