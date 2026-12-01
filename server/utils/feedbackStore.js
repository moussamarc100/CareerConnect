const { readData, writeData } = require("./database");

const FILE = "feedback";

function readAll() {
    const all = readData(FILE);
    return Array.isArray(all) ? all : [];
}

function isSame(entry, userId, resumeId) {
    return entry.userId === userId && entry.resumeId === resumeId;
}

function getSavedFeedback(userId, resumeId) {
    return readAll().find((entry) => isSame(entry, userId, resumeId)) || null;
}

function saveFeedback(record) {
    const others = readAll().filter((entry) => !isSame(entry, record.userId, record.resumeId));
    writeData(FILE, [...others, record]);
    return record;
}

function deleteFeedbackForResume(userId, resumeId) {
    const all = readAll();
    const kept = all.filter((entry) => !isSame(entry, userId, resumeId));

    if (kept.length !== all.length) {
        writeData(FILE, kept);
    }
}

module.exports = { getSavedFeedback, saveFeedback, deleteFeedbackForResume };