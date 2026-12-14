// True if the browser/Node knows this timezone name, for example "Asia/Kolkata".
export const isValidTimeZone = (value) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
};