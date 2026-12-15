import path from "path";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import AppError from "../utils/AppError.js";
import { inspectZip } from "../utils/zipInspect.js";
import { DOCUMENT_LIMITS, DOCUMENT_TYPES } from "../config/documents.js";

const PDF_MAGIC = "%PDF-";
const ZIP_MAGIC = 0x04034b50; // "PK\x03\x04"

export const getExtension = (filename) =>
  path.extname(String(filename || "")).slice(1).toLowerCase();

const withTimeout = (promise, ms) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new AppError("This file took too long to read. Try a smaller or simpler file.", 422)),
      ms
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });

// Cleans extracted text: unified line breaks, no control characters, no huge blank gaps.
const normalizeText = (raw) =>
  String(raw)
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();

// Cut text without leaving half of an emoji or other 2-part character at the end
const cutText = (text, max) => {
  const cut = text.slice(0, max);
  const last = cut.charCodeAt(cut.length - 1);
  return last >= 0xd800 && last <= 0xdbff ? cut.slice(0, -1) : cut;
};

// Frees the PDF's memory. A failure here must never break a successful read.
const releasePdf = async (pdf) => {
  try {
    if (typeof pdf?.destroy === "function") await pdf.destroy();
    else if (typeof pdf?.loadingTask?.destroy === "function") await pdf.loadingTask.destroy();
  } catch {
    // Ignore: this is only cleanup
  }
};

const readPdf = async (buffer) => {
  if (!buffer.subarray(0, 1024).includes(PDF_MAGIC)) {
    throw new AppError("This file is not a valid PDF.", 422);
  }

  let pdf = null;
  try {
    // new Uint8Array(...) makes a copy, because PDF.js takes ownership of the data
    pdf = await getDocumentProxy(new Uint8Array(buffer));

    if (pdf.numPages > DOCUMENT_LIMITS.maxPdfPages) {
      throw new AppError(
        `This PDF has ${pdf.numPages} pages. The limit is ${DOCUMENT_LIMITS.maxPdfPages} pages.`,
        422
      );
    }

    const { totalPages, text } = await extractText(pdf, { mergePages: true });
    return { text, pageCount: totalPages };
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error?.name === "PasswordException") {
      throw new AppError("This PDF is password-protected. Remove the password and upload it again.", 422);
    }
    throw new AppError("Could not read this PDF. The file may be damaged.", 422);
    } finally {
    releasePdf(pdf);
  }
};

const readDocx = async (buffer) => {
  const invalid = new AppError("This file is not a valid Word (.docx) document.", 422);

  if (buffer.length < 4 || buffer.readUInt32LE(0) !== ZIP_MAGIC) throw invalid;

  let info;
  try {
    info = inspectZip(buffer);
  } catch {
    throw invalid;
  }

  if (!info.names.includes("word/document.xml")) throw invalid;

  if (
    info.entryCount > DOCUMENT_LIMITS.maxZipEntries ||
    info.totalUncompressedBytes > DOCUMENT_LIMITS.maxZipUncompressedBytes
  ) {
    throw new AppError("This Word file is too large or too complex to read safely.", 422);
  }

  try {
    const result = await mammoth.extractRawText({ buffer });
    return { text: result.value, pageCount: null };
  } catch {
    throw new AppError("Could not read this Word document. The file may be damaged.", 422);
  }
};

const readPlainText = async (buffer) => {
  // Real text files contain no NUL bytes. Programs and images do.
  if (buffer.subarray(0, 8000).includes(0)) {
    throw new AppError("This looks like a binary file, not a text file.", 422);
  }

  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    return { text, pageCount: null };
  } catch {
    throw new AppError(
      "This text file must be saved as UTF-8. In Notepad, choose Save As and set Encoding to UTF-8.",
      422
    );
  }
};

/**
 * Checks the file and returns its readable text.
 * The file is only ever held in memory. It is never saved or run.
 */
export const extractDocument = async ({ buffer, originalName }) => {
  const extension = getExtension(originalName);

  if (!DOCUMENT_TYPES.includes(extension)) {
    throw new AppError("Unsupported file type. Upload a PDF, Word (.docx), .txt or .md file.", 400);
  }
  if (!buffer || buffer.length === 0) throw new AppError("The file is empty.", 400);

  let result;
  if (extension === "pdf") {
    result = await withTimeout(readPdf(buffer), DOCUMENT_LIMITS.extractTimeoutMs);
  } else if (extension === "docx") {
    result = await withTimeout(readDocx(buffer), DOCUMENT_LIMITS.extractTimeoutMs);
  } else {
    result = await readPlainText(buffer);
  }

  const text = normalizeText(result.text);

  if (text.length < 20) {
    throw new AppError(
      extension === "pdf"
        ? "No readable text found. This PDF may contain scanned images. Text recognition (OCR) is not supported yet."
        : "No readable text found in this file.",
      422
    );
  }

  const wasCut = text.length > DOCUMENT_LIMITS.maxStoredChars;

  return {
    extension,
    text: wasCut ? cutText(text, DOCUMENT_LIMITS.maxStoredChars) : text,
    pageCount: result.pageCount ?? null,
    wasCut,
  };
};