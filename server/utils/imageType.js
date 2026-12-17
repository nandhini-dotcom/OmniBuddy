const PNG_START = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// Looks at the first bytes of the file. The file name and the browser's claim are never trusted.
// Returns "image/jpeg", "image/png", "image/gif", "image/webp", or null.
export const detectImageType = (buffer) => {
  if (!buffer || buffer.length < 12) return null;

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (buffer.subarray(0, 8).equals(PNG_START)) return "image/png";

  const gifStart = buffer.toString("latin1", 0, 6);
  if (gifStart === "GIF87a" || gifStart === "GIF89a") return "image/gif";

  if (buffer.toString("latin1", 0, 4) === "RIFF" && buffer.toString("latin1", 8, 12) === "WEBP") {
    return "image/webp";
  }

  return null;
};