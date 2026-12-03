// "Priya Kumar" -> "PK"
export const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "U";

// "Priya Kumar" -> "Priya"
export const getFirstName = (name = "") => name.trim().split(/\s+/)[0] || "there";