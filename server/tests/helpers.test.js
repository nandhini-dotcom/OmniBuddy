import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { normalizeHistory } from "../services/ai/aiService.js";
import { normalizeCode } from "../services/platformLinkService.js";
import { normalizeTelegramUpdate, parseCommand } from "../integrations/telegram/telegramNormalizer.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { looksSensitive } from "../utils/sensitive.js";

test("AI history alternates, starts with the user, and drops empty or system turns", () => {
  const result = normalizeHistory([
    { role: "assistant", content: "hi" },
    { role: "user", content: "a" },
    { role: "user", content: "b" },
    { role: "assistant", content: "c" },
    { role: "system", content: "x" },
    { role: "user", content: "" },
  ]);
  assert.deepEqual(result, [
    { role: "user", content: "a\n\nb" },
    { role: "assistant", content: "c" },
  ]);
});

test("link codes ignore case, spaces and dashes", () => {
  assert.equal(normalizeCode("ab-cd 12"), "ABCD12");
  assert.equal(normalizeCode(null), "");
});

test("Telegram commands are parsed, including the @botname form", () => {
  assert.deepEqual(parseCommand("/link ABCD-EFGH"), { name: "link", args: "ABCD-EFGH" });
  assert.deepEqual(parseCommand("/start@OmniBuddyBot"), { name: "start", args: "" });
  assert.deepEqual(parseCommand("/Help"), { name: "help", args: "" });
  assert.equal(parseCommand("hello there"), null);
});

test("Telegram updates: only real private text from people is accepted", () => {
  const base = {
    update_id: 1,
    message: { message_id: 7, chat: { id: 55, type: "private" }, from: { id: 55, first_name: "Priya", username: "priya" }, text: " hello " },
  };
  const ok = normalizeTelegramUpdate(base);
  assert.equal(ok.userId, "55");
  assert.equal(ok.message, "hello");
  assert.equal(ok.messageId, "55:7");
  assert.equal(ok.displayName, "@priya");

  const group = structuredClone(base);
  group.message.chat.type = "group";
  assert.equal(normalizeTelegramUpdate(group), null);

  const bot = structuredClone(base);
  bot.message.from.is_bot = true;
  assert.equal(normalizeTelegramUpdate(bot), null);

  assert.equal(normalizeTelegramUpdate({ update_id: 2 }), null);
});

test("search text is made safe for pattern matching", () => {
  assert.equal(escapeRegex("a.b*c(d)"), "a\\.b\\*c\\(d\\)");
});

test("secrets are spotted before they are saved as memories", () => {
  assert.equal(looksSensitive("my password is 123"), true);
  assert.equal(looksSensitive("my aadhaar number"), true);
  assert.equal(looksSensitive("4111 1111 1111 1111"), true);
  assert.equal(looksSensitive("I like tea and short answers"), false);
});