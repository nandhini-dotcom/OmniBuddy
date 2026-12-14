// Reminders are saved as an exact moment (UTC) plus the timezone the person chose.
// These helpers convert between "9:30 AM in Asia/Kolkata" and that exact moment.

const pad = (number) => String(number).padStart(2, "0");

const getZonedParts = (date, timeZone) => {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const parts = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") parts[part.type] = Number(part.value);
  }
  if (parts.hour === 24) parts.hour = 0;
  return parts;
};

// How far the timezone is ahead of UTC at that moment, in milliseconds
const getOffsetMs = (date, timeZone) => {
  const p = getZonedParts(date, timeZone);
  const wallAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const wholeSeconds = Math.floor(date.getTime() / 1000) * 1000;
  return wallAsUtc - wholeSeconds;
};

// "2026-12-20T09:30" typed in a timezone -> the exact Date (or null if invalid)
export const zonedInputToDate = (value, timeZone) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value || "");
  if (!match) return null;

  try {
    const [, year, month, day, hour, minute] = match.map(Number);
    const wallAsUtc = Date.UTC(year, month - 1, day, hour, minute);

    // Two passes so daylight saving changes are handled correctly
    const firstGuess = wallAsUtc - getOffsetMs(new Date(wallAsUtc), timeZone);
    const result = wallAsUtc - getOffsetMs(new Date(firstGuess), timeZone);

    const date = new Date(result);
    return Number.isNaN(date.getTime()) ? null : date;
  } catch {
    return null;
  }
};

// An exact moment -> "2026-12-20T09:30" as seen in that timezone (for the input box)
export const dateToZonedInput = (value, timeZone) => {
  const p = getZonedParts(new Date(value), timeZone);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
};

// "Sat, 20 Dec 2026, 9:30 AM"
export const formatReminderTime = (value, timeZone) => {
  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone,
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return new Date(value).toLocaleString();
  }
};