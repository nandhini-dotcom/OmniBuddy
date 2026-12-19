import { Link } from "react-router-dom";
import {
  ArrowRight,
  BellRing,
  Brain,
  FileText,
  Image as ImageIcon,
  Languages,
  MessageSquare,
  Send,
} from "lucide-react";

const features = [
  {
    icon: MessageSquare,
    title: "AI chat",
    text: "Natural conversations with context, in Tamil, English and other languages.",
    points: ["Rename, delete and search your conversations", "Copy and regenerate answers", "Several AI services with automatic backup"],
  },
  {
    icon: FileText,
    title: "Document assistant",
    text: "Upload a document, then summarize it, have hard ideas explained, or ask questions.",
    points: ["PDF, Word (.docx), text and Markdown files", "The file itself is not stored, only its text", "Scanned PDFs (pictures of pages) are not supported yet"],
  },
  {
    icon: ImageIcon,
    title: "Image assistant",
    text: "Show a picture and ask what it contains, what its text says, or to explain it.",
    points: ["JPG, PNG, WebP and GIF", "Resized on your device, location data removed", "Nothing is saved after you leave the page"],
  },
  {
    icon: Languages,
    title: "Translation",
    text: "Translate between Tamil, English, Hindi and more.",
    points: ["Tamil to English and English to Tamil", "Your text is not saved"],
  },
  {
    icon: BellRing,
    title: "Reminders",
    text: "Create reminders with the right timezone and see what is coming up.",
    points: ["Alerts appear while OmniBuddy is open", "Delivery through other apps may come later"],
  },
  {
    icon: Brain,
    title: "Saved memories",
    text: "Tell OmniBuddy what to remember, such as how you like answers.",
    points: ["Saved only when you add them", "View or delete any time", "Passwords and ID numbers are refused"],
  },
  {
    icon: Send,
    title: "Telegram",
    text: "Chat with the same assistant from the Telegram app.",
    points: ["Connect with a one-time code", "Your Telegram chats appear in your history", "Text messages only for now"],
  },
];

export default function Features() {
  return (
    <>
      <section className="hero-bg">
        <div className="container-page py-16 text-center sm:py-20">
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Everything in <span className="gradient-text">one assistant</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
            Here is what OmniBuddy can do today, including what it cannot do yet.
          </p>
        </div>
      </section>

      <section className="container-page pb-16">
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
          {features.map(({ icon: Icon, title, text, points }) => (
            <div key={title} className="card p-6">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-linear-to-br from-indigo-500 to-fuchsia-500 text-white">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="mt-4 text-lg font-semibold text-ink">{title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">{text}</p>
              <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
                {points.map((point) => (
                  <li key={point} className="flex gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link to="/register" className="btn btn-primary btn-lg">
            Try it free
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}