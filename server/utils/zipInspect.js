// A .docx file is a ZIP archive. This reads its table of contents (the "central directory")
// WITHOUT unpacking anything, so we can reject suspicious files before reading them.
// Throws an error if the data is not a valid ZIP.

const END_OF_DIRECTORY = 0x06054b50;
const DIRECTORY_ENTRY = 0x02014b50;

export const inspectZip = (buffer) => {
  if (buffer.length < 22) throw new Error("Too small to be a ZIP file");

  // The end record sits in the last bytes of the file
  const lowest = Math.max(0, buffer.length - 22 - 65535);
  let end = -1;
  for (let i = buffer.length - 22; i >= lowest; i -= 1) {
    if (buffer.readUInt32LE(i) === END_OF_DIRECTORY) {
      end = i;
      break;
    }
  }
  if (end === -1) throw new Error("ZIP directory not found");

  const entryCount = buffer.readUInt16LE(end + 10);
  const directorySize = buffer.readUInt32LE(end + 12);
  const directoryOffset = buffer.readUInt32LE(end + 16);
  if (directoryOffset + directorySize > buffer.length) throw new Error("Broken ZIP directory");

  const names = [];
  let totalUncompressedBytes = 0;
  let position = directoryOffset;

  for (let n = 0; n < entryCount; n += 1) {
    if (position + 46 > buffer.length || buffer.readUInt32LE(position) !== DIRECTORY_ENTRY) {
      throw new Error("Broken ZIP entry");
    }

    const uncompressedSize = buffer.readUInt32LE(position + 24);
    const nameLength = buffer.readUInt16LE(position + 28);
    const extraLength = buffer.readUInt16LE(position + 30);
    const commentLength = buffer.readUInt16LE(position + 32);

    names.push(buffer.toString("utf8", position + 46, position + 46 + nameLength));
    totalUncompressedBytes += uncompressedSize;
    position += 46 + nameLength + extraLength + commentLength;
  }

  return { names, entryCount, totalUncompressedBytes };
};