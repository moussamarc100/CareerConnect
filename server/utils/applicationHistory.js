function getHistory(application) {
    if (Array.isArray(application.history) && application.history.length > 0) {
        return application.history;
    }
    return [{ status: "Applied", changedAt: application.appliedAt }];
}

module.exports = { getHistory };