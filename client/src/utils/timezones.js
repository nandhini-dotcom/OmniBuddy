const FALLBACK_ZONES = [
  "UTC",
  "Asia/Kolkata",
  "Asia/Colombo",
  "Asia/Singapore",
  "Asia/Dubai",
  "Asia/Tokyo",
  "Europe/London",
  "Europe/Paris",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Australia/Sydney",
];

// Every timezone the browser knows, with UTC added at the top.
export const getTimezones = () => {
  let zones = [];
  try {
    if (typeof Intl.supportedValuesOf === "function") {
      zones = Intl.supportedValuesOf("timeZone");
    }
  } catch {
    // Older browsers: use the short list below.
  }
  if (!zones.length) zones = FALLBACK_ZONES;
  return zones.includes("UTC") ? zones : ["UTC", ...zones];
};

// The timezone this device is set to, for example "Asia/Calcutta"
export const detectTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
};