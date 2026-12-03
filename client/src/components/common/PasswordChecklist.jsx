import { Check, Circle } from "lucide-react";

// These rules match the server rules in validators/authValidators.js
export const passwordRules = [
  { label: "At least 8 characters", test: (value) => value.length >= 8 },
  { label: "Contains a letter", test: (value) => /[A-Za-z]/.test(value) },
  { label: "Contains a number", test: (value) => /\d/.test(value) },
];

// Returns an error message, or "" if the password is fine.
export const getPasswordError = (value) => {
  if (!value) return "Password is required";
  if (value.length > 72) return "Password must be 72 characters or fewer";
  const failed = passwordRules.find((rule) => !rule.test(value));
  return failed ? failed.label : "";
};

export default function PasswordChecklist({ value }) {
  return (
    <ul className="mt-2 space-y-1">
      {passwordRules.map((rule) => {
        const passed = rule.test(value);
        return (
          <li
            key={rule.label}
            className={`flex items-center gap-2 text-xs ${
              passed ? "text-emerald-500" : "text-ink-soft"
            }`}
          >
            {passed ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
            {rule.label}
          </li>
        );
      })}
    </ul>
  );
}