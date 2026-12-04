// Analytics for one recruiter (US#09-SP4): how many applicants sit in each status across
// all of their postings, and how many applications arrived each week.
// Withdrawn applications are left out of the pipeline, like everywhere else.
const PIPELINE_STATUSES = ["Applied", "Under Review", "Interview", "Offered", "Rejected"];

// Monday-to-Sunday UTC weeks, the same rule as the frontend's groupByWeek.js.
function mondayOf(date) {
    const monday = new Date(date);
    monday.setUTCHours(0, 0, 0, 0);
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
    return monday;
}

// Every week is listed, including weeks with no applications. Withdrawn applications still
// count here because they were received. Invalid or future dates are ignored.
function groupByWeek(applications, numberOfWeeks, now = new Date()) {
    const firstMonday = mondayOf(now);
    firstMonday.setUTCDate(firstMonday.getUTCDate() - (numberOfWeeks - 1) * 7);

    const weeks = [];
    for (let index = 0; index < numberOfWeeks; index++) {
        const start = new Date(firstMonday);
        start.setUTCDate(start.getUTCDate() + index * 7);
        weeks.push({ weekStart: start.toISOString().slice(0, 10), count: 0 });
    }

    for (const application of applications) {
        const submitted = new Date(application.appliedAt);
        if (!application.appliedAt || Number.isNaN(submitted.getTime()) || submitted > now) {
            continue;
        }
        const key = mondayOf(submitted).toISOString().slice(0, 10);
        const week = weeks.find((item) => item.weekStart === key);
        if (week) {
            week.count += 1;
        }
    }

    return weeks;
}

function computeRecruiterStats(recruiterId, jobs, applications, numberOfWeeks = 12, now = new Date()) {
    const myJobs = jobs.filter((job) => job.recruiterId === recruiterId);
    const myJobIds = new Set(myJobs.map((job) => job.id));
    const mine = applications.filter((application) => myJobIds.has(application.jobId));
    const active = mine.filter((application) => application.status !== "Withdrawn");

    const pipeline = {};
    for (const status of PIPELINE_STATUSES) {
        pipeline[status] = active.filter((application) => application.status === status).length;
    }

    return {
        postings: myJobs.length,
        openPostings: myJobs.filter((job) => job.status === "open").length,
        totalApplications: active.length,
        shortlisted: active.filter((application) => application.shortlisted === true).length,
        pipeline,
        weekly: groupByWeek(mine, numberOfWeeks, now),
        weeks: numberOfWeeks,
    };
}

module.exports = { computeRecruiterStats, groupByWeek, PIPELINE_STATUSES };
