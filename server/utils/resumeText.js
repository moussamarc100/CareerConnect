const path = require("path");

const MAX_TEXT_LENGTH = 15000;
const MIN_TEXT_LENGTH = 50;

class ResumeTextError extends Error {
    constructor(code, message) {
        super(message);
        this.name = "ResumeTextError";
        this.code = code;
    }
}

async function extractPdf(buffer) {
    const { PDFParse } = require("pdf-parse");
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
        const result = await parser.getText();
        return result.text || "";
    } finally {
        await parser.destroy();
    }
}

async function extractDocx(buffer) {
    const mammoth = require("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return result.value || "";
}

function cleanText(raw) {
    return raw
        .replace(/\r/g, "")
        .replace(/^-- \d+ of \d+ --$/gm, "")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

async function extractResumeText(buffer, fileName) {
    const extension = path.extname(String(fileName || "")).toLowerCase();

    if (extension !== ".pdf" && extension !== ".docx") {
        throw new ResumeTextError(
            "unsupported",
            "AI feedback works with PDF and DOCX resumes. Please upload your resume again as a PDF or DOCX."
        );
    }

    let raw;
    try {
        raw = extension === ".pdf" ? await extractPdf(buffer) : await extractDocx(buffer);
    } catch (error) {
        console.error("Resume text extraction failed:", error);
        throw new ResumeTextError(
            "unreadable",
            "We could not read your resume file. Please upload it again as a PDF or DOCX."
        );
    } 

    const text = cleanText(raw);

    if (text.length < MIN_TEXT_LENGTH) {
        throw new ResumeTextError(
            "empty",
            "We could not find enough text in your resume. If it is a scan or an image, please upload a version with selectable text."
        );
    }

    return text.slice(0, MAX_TEXT_LENGTH);
}

module.exports = { extractResumeText, ResumeTextError, MAX_TEXT_LENGTH, MIN_TEXT_LENGTH };