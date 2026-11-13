// Summary numbers for one job seeker's applications.
// Withdrawn applications are ignored everywhere.
function computeStats(applications) {
    const active = applications.filter((application) => application.status !== "Withdrawn");
    const count = (status) => active.filter((application) => application.status === status).length;

    const total = active.length;
    const applied = count("Applied");

    return {
        total,
        applied,
        underReview: count("Under Review"),
        interviews: count("Interview"),
        offers: count("Offered"),
        rejections: count("Rejected"),
        // Applications that moved past "Applied", as a whole percentage of the total.
        responseRate: total === 0 ? 0 : Math.round(((total - applied) / total) * 100),
    };
}

module.exports = { computeStats };