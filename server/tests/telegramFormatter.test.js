import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { splitMessage, toTelegramHtml } from "../integrations/telegram/telegramFormatter.js";

test("a short message stays in one piece", () => {
  assert.deepEqual(splitMessage("Hello there"), ["Hello there"]);
});

test("a long message is split and every piece fits", () => {
  const text = Array.from({ length: 200 }, (_, i) => `Line number ${i} with some words`).join("\n");
  const chunks = splitMessage(text, 500);
  assert.ok(chunks.length > 1);
  for (const chunk of chunks) assert.ok(chunk.length <= 504, `piece too long: ${chunk.length}`);
  assert.equal(chunks.join("\n").includes("Line number 199"), true);
});

test("a very long single line is cut into pieces", () => {
  const chunks = splitMessage("x".repeat(2000), 500);
  assert.ok(chunks.length >= 4);
  for (const chunk of chunks) assert.ok(chunk.length <= 504);
});

test("a code block that is cut stays balanced in every piece", () => {
  const text = "```\n" + Array.from({ length: 300 }, (_, i) => `code line ${i}`).join("\n") + "\n```";
  const chunks = splitMessage(text, 500);
  assert.ok(chunks.length > 1);
  for (const chunk of chunks) {
    assert.equal((chunk.match(/```/g) || []).length % 2, 0, "unbalanced code fence");
  }
});

test("HTML in the AI's text cannot inject tags", () => {
  const html = toTelegramHtml("<script>alert(1)</script> & done");
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(html.includes("&amp;"));
});

test("bold, headings, bullets and links convert", () => {
  assert.equal(toTelegramHtml("**strong**"), "<b>strong</b>");
  assert.equal(toTelegramHtml("# Title"), "<b>Title</b>");
  assert.equal(toTelegramHtml("- item"), "• item");
  assert.equal(
    toTelegramHtml("[site](https://example.com)"),
    '<a href="https://example.com">site</a>'
  );
});

test("code blocks and inline code are escaped and kept", () => {
  assert.equal(toTelegramHtml("```js\n<div>\n```"), "<pre>&lt;div&gt;</pre>");
  assert.equal(toTelegramHtml("use `a < b` here"), "use <code>a &lt; b</code> here");
});