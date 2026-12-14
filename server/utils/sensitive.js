// A simple safety net, not a perfect detector. It stops the most obvious
// secrets from being saved as "memories" that are later sent to the AI.
const PATTERNS = [
  /\b(password|passcode|passphrase|cvv|otp)\b/i,
  /\b(aadhaar|aadhar|ssn)\b/i,
  // 12 to 19 digits in a row, optionally split by spaces or dashes (card-like numbers)
  /\b\d(?:[\s-]?\d){11,18}\b/,
];

export const looksSensitive = (text) => PATTERNS.some((pattern) => pattern.test(text));