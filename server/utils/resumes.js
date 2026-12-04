// Helpers for a job seeker's list of named resumes (US-33).
//
// The profile stores `resumes: [{ id, label, fileName, uploadedAt, isPrimary }]`.
// The old single-resume fields (resumeId, resumeName, resumeUploadedAt) are kept as a
// mirror of the PRIMARY resume, so recruiter views, the AI feedback and older code keep working.
// Everything here is a pure function: it never reads or writes a file.

const MAX_RESUMES = 5;
const MAX_LABEL_LENGTH = 40;

// A profile saved before US-33 only has resumeId/resumeName. Show it as one primary resume.
function getResumes(profile) {
    if (profile && Array.isArray(profile.resumes)) {
        return profile.resumes;
    }
    if (profile && profile.resumeId) {
        const fileName = profile.resumeName || "resume";
        return [
            {
                id: profile.resumeId,
                // "CV Harsh.pdf" is shown as "CV Harsh" (the file name keeps its extension).
                label: (fileName.replace(/\.[^.]+$/, "").trim() || fileName).slice(0, MAX_LABEL_LENGTH),
                fileName,
                uploadedAt: profile.resumeUploadedAt || profile.updatedAt || "",
                isPrimary: true,
            },
        ];
    }
    return [];
}

function findResume(profile, resumeId) {
    return getResumes(profile).find((resume) => resume.id === resumeId) || null;
}

function getPrimaryResume(profile) {
    const resumes = getResumes(profile);
    return resumes.find((resume) => resume.isPrimary) || resumes[0] || null;
}

// Exactly one resume is primary (the first one if none is marked), or none if the list is empty.
function normalizePrimary(resumes) {
    if (resumes.length === 0) {
        return [];
    }
    const primaryId = (resumes.find((resume) => resume.isPrimary) || resumes[0]).id;
    return resumes.map((resume) => ({ ...resume, isPrimary: resume.id === primaryId }));
}

// Returns the profile with the new list and the legacy fields copied from the primary resume.
function withResumes(profile, resumes) {
    const list = normalizePrimary(resumes);
    const rest = { ...(profile || {}) };
    delete rest.resumeId;
    delete rest.resumeName;
    delete rest.resumeUploadedAt;
    delete rest.resumes;
    const updated = { ...rest, resumes: list, updatedAt: new Date().toISOString() };
    const primary = list.find((resume) => resume.isPrimary);

    if (primary) {
        updated.resumeId = primary.id;
        updated.resumeName = primary.fileName;
        updated.resumeUploadedAt = primary.uploadedAt;
    }
    return updated;
}

// Label typed by the user. A blank label falls back to the file name without its extension.
// Returns { label } or { error }.
function cleanLabel(rawLabel, fileName) {
    const typed = typeof rawLabel === "string" ? rawLabel.trim() : "";

    if (typed.length > MAX_LABEL_LENGTH) {
        return { error: `The resume name must be ${MAX_LABEL_LENGTH} characters or less.` };
    }
    if (typed) {
        return { label: typed };
    }

    const fallback = String(fileName || "Resume").replace(/\.[^.]+$/, "").trim();
    return { label: (fallback || "Resume").slice(0, MAX_LABEL_LENGTH) };
}

function labelIsTaken(resumes, label, exceptId = null) {
    const wanted = label.toLowerCase();
    return resumes.some((resume) => resume.id !== exceptId && resume.label.toLowerCase() === wanted);
}

// What the frontend receives (the file id is the resume id, the file path is never exposed).
function publicResume(resume) {
    return {
        id: resume.id,
        label: resume.label,
        fileName: resume.fileName,
        uploadedAt: resume.uploadedAt,
        isPrimary: resume.isPrimary === true,
    };
}

module.exports = {
    MAX_RESUMES,
    MAX_LABEL_LENGTH,
    getResumes,
    findResume,
    getPrimaryResume,
    normalizePrimary,
    withResumes,
    cleanLabel,
    labelIsTaken,
    publicResume,
};
