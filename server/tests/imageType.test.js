import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { detectImageType } from "../utils/imageType.js";

const padded = (bytes, length = 16) => Buffer.concat([Buffer.from(bytes), Buffer.alloc(length)]);

test("recognises the four allowed image types by their first bytes", () => {
  assert.equal(detectImageType(padded([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  assert.equal(detectImageType(padded([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "image/png");
  assert.equal(detectImageType(Buffer.concat([Buffer.from("GIF89a", "latin1"), Buffer.alloc(16)])), "image/gif");
  assert.equal(
    detectImageType(Buffer.concat([Buffer.from("RIFF", "latin1"), Buffer.alloc(4), Buffer.from("WEBP", "latin1"), Buffer.alloc(8)])),
    "image/webp"
  );
});

test("rejects text, programs and tiny buffers pretending to be images", () => {
  assert.equal(detectImageType(Buffer.from("This is just a text file, not a picture.")), null);
  assert.equal(detectImageType(Buffer.from("MZ" + "\0".repeat(40), "latin1")), null); // a Windows program
  assert.equal(detectImageType(Buffer.alloc(3)), null);
  assert.equal(detectImageType(null), null);
});