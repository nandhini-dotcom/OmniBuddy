const escapeHtml = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Cuts a long answer into pieces that fit in one Telegram message.
// A code block that is cut in the middle is closed and re-opened, so it still looks right.
export const splitMessage = (text, max = 3000) => {
  const lines = [];
  for (const line of text.split("\n")) {
    if (line.length <= max) lines.push(line);
    else for (let i = 0; i < line.length; i += max) lines.push(line.slice(i, i + max));
  }

  const chunks = [];
  let current = "";
  let inFence = false;

  const flush = () => {
    if (current.trim() === "") {
      current = "";
      return;
    }
    chunks.push(inFence ? `${current}\n\`\`\`` : current);
    current = inFence ? "```\n" : "";
  };

  for (const line of lines) {
    if (current !== "" && current.length + line.length + 1 > max) flush();

    if (current === "" || current.endsWith("\n")) current += line;
    else current += `\n${line}`;

    if (line.trim().startsWith("```")) inFence = !inFence;
  }

  if (current.trim() !== "" && current !== "```\n") chunks.push(current);
  return chunks.length > 0 ? chunks : [""];
};

// Converts the AI's Markdown into the small HTML that Telegram understands.
export const toTelegramHtml = (markdown) => {
  const codeBlocks = [];
  const inlineCodes = [];

  let text = markdown.replace(/```[^\n]*\n([\s\S]*?)```/g, (_, code) => {
    codeBlocks.push(`<pre>${escapeHtml(code.replace(/\n$/, ""))}</pre>`);
    return `\u0000B${codeBlocks.length - 1}\u0000`;
  });

  text = text.replace(/`([^`\n]+)`/g, (_, code) => {
    inlineCodes.push(`<code>${escapeHtml(code)}</code>`);
    return `\u0000I${inlineCodes.length - 1}\u0000`;
  });

  text = escapeHtml(text);
  text = text.replace(/^#{1,6}\s+(.+)$/gm, "<b>$1</b>");
  text = text.replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>");
  text = text.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>');
  text = text.replace(/^(\s*)[-*]\s+/gm, "$1• ");

  return text
    .replace(/\u0000I(\d+)\u0000/g, (_, index) => inlineCodes[Number(index)])
    .replace(/\u0000B(\d+)\u0000/g, (_, index) => codeBlocks[Number(index)]);
};