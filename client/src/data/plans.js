// The Pricing page is built from this list. No payments are taken today.
export const plans = [
  {
    id: "free",
    name: "Free",
    price: "₹0",
    status: "available",
    description: "Everything OmniBuddy offers today.",
    features: [
      "AI chat in Tamil, English and more",
      "Document assistant (PDF, Word, text)",
      "Image assistant",
      "Translation, reminders and saved memories",
      "Telegram connection",
    ],
    cta: { label: "Get started", to: "/register" },
  },
  {
    id: "plus",
    name: "Plus",
    price: "Not available yet",
    status: "planned",
    description: "A paid plan with higher limits may come later. Nothing is final.",
    features: ["Higher usage limits (planned)"],
    cta: null,
  },
];