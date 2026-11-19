// Client-side check of a resume file before upload (the server checks again).
export const RESUME_EXTENSIONS = ['.pdf', '.doc', '.docx'];
export const MAX_RESUME_BYTES = 5 * 1024 * 1024; // same limit as the server

// Returns an error message if the file can't be used as a resume, otherwise ''.
export function checkResumeFile(file) {
  const name = String(file.name || '').toLowerCase();
  if (!RESUME_EXTENSIONS.some((extension) => name.endsWith(extension))) {
    return 'Please choose a PDF, DOC or DOCX file.';
  }
  if (file.size > MAX_RESUME_BYTES) {
    return 'The resume must be 5MB or less.';
  }
  return '';
}
