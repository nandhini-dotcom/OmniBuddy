import { Link } from "react-router-dom";
import { ArrowRight, Check, Clock, Lock, ShieldCheck, Sparkles, X } from "lucide-react";

const channels = [
  { name: "Website", ok: true, status: "Available", text: "Chat, documents, pictures, translation, reminders and memory." },
  { name: "Telegram", ok: true, status: "Available", text: "Chat with the same assistant in the Telegram app after you connect your account." },
  { name: "WhatsApp", ok: false, status: "Not available", text: "WhatsApp's business rules do not allow general-purpose AI assistants." },
  { name: "Instagram", ok: false, status: "Not available yet", text: "Not part of this release." },
];

const promises = [
  "Your conversations belong to you and are kept private to your account.",
  "Administrators see numbers only, never your chats, documents or memories.",
  "OmniBuddy saves a memory only when you add it yourself, and you can delete it any time.",
  "You can delete your account and all its data from Settings.",
];

export default function About() {
  return (
    <>
      <section className="hero-bg">
        <div className="container-page py-16 text-center sm:py-24">
          <span className="badge">
            <Sparkles className="h-3.5 w-3.5" />
            About OmniBuddy
          </span>
          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            One assistant that <span className="gradient-text">speaks your language</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
            OmniBuddy is an AI assistant built to work well in Tamil and English. It runs on one
            central service, so the website and Telegram give you the same assistant and the same
            private history.
          </p>
        </div>
      </section>

      <section className="container-page py-12">
        <h2 className="text-2xl font-bold text-ink">Where you can use it</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {channels.map((channel) => (
            <div key={channel.name} className="card p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-ink">{channel.name}</h3>
                <span className={`badge ${channel.ok ? "text-emerald-500" : ""}`}>
                  {channel.ok ? <Check className="h-3.5 w-3.5" /> : channel.status === "Not available" ? <X className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                  {channel.status}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{channel.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page pb-16">
        <div className="card grid gap-8 p-6 sm:p-10 lg:grid-cols-2">
          <div>
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand/10 text-brand">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <h2 className="mt-5 text-2xl font-bold text-ink">Our promises</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              To answer you, your messages are sent to the AI service that is working at that
              moment. We choose providers carefully, but you should not share secrets such as
              passwords or card numbers in any chat.
            </p>
            <Link to="/register" className="btn btn-primary mt-6">
              Create a free account
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <ul className="space-y-3">
            {promises.map((item) => (
              <li key={item} className="flex items-start gap-3 rounded-xl bg-surface-2 px-4 py-3 text-sm text-ink">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}