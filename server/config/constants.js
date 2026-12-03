// Keep the LANGUAGES list in sync with client/src/utils/languages.js
export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "ta", label: "Tamil (தமிழ்)" },
  { code: "hi", label: "Hindi (हिन्दी)" },
  { code: "te", label: "Telugu (తెలుగు)" },
  { code: "ml", label: "Malayalam (മലയാളം)" },
  { code: "kn", label: "Kannada (ಕನ್ನಡ)" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "ar", label: "Arabic" },
  { code: "ja", label: "Japanese" },
  { code: "zh", label: "Chinese" },
];

export const LANGUAGE_CODES = LANGUAGES.map((language) => language.code);

export const PLATFORMS = ["web", "whatsapp", "instagram", "telegram"];
export const EXTERNAL_PLATFORMS = ["whatsapp", "instagram", "telegram"];
export const MESSAGE_ROLES = ["user", "assistant", "system"];

export const DEFAULT_CONVERSATION_TITLE = "New conversation";