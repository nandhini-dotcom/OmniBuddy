import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { inspectZip } from "../utils/zipInspect.js";

// Builds the smallest valid "table of contents" of a ZIP file (no real file data needed)
const makeZip = (files) => {
  const entries = files.map(({ name, size }) => {
    const nameBytes = Buffer.from(name);
    const entry = Buffer.alloc(46 + nameBytes.length);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt32LE(size, 24);
    entry.writeUInt16LE(nameBytes.length, 28);
    nameBytes.copy(entry, 46);
    return entry;
  });
  const directory = Buffer.concat(entries);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(0, 16);
  return Buffer.concat([directory, end]);
};

test("reads file names and the total unpacked size", () => {
  const info = inspectZip(
    makeZip([
      { name: "word/document.xml", size: 1000 },
      { name: "[Content_Types].xml", size: 500 },
    ])
  );
  assert.deepEqual(info.names, ["word/document.xml", "[Content_Types].xml"]);
  assert.equal(info.entryCount, 2);
  assert.equal(info.totalUncompressedBytes, 1500);
});

test("a huge declared size is visible, so a ZIP bomb can be refused", () => {
  const info = inspectZip(makeZip([{ name: "word/document.xml", size: 4000000000 }]));
  assert.ok(info.totalUncompressedBytes > 50 * 1024 * 1024);
});

test("garbage and tiny files are rejected", () => {
  assert.throws(() => inspectZip(Buffer.alloc(100)));
  assert.throws(() => inspectZip(Buffer.alloc(5)));
  assert.throws(() => inspectZip(Buffer.from("not a zip file at all, just some words")));
});