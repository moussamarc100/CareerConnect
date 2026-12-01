export function buildFeedbackRequest(resumeId, jobId) {
  const body = {};

  if (resumeId) {
    body.resumeId = resumeId;
  }
  if (jobId) {
    body.jobId = jobId;
  }

  if (Object.keys(body).length === 0) {
    return {};
  }

  return { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

export function formatSavedDate(isoDate) {
  const date = new Date(isoDate);

  if (!isoDate || Number.isNaN(date.getTime())) {
    return '';
  }

  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function describeFeedback(result) {
  const date = formatSavedDate(result && result.generatedAt);
  const parts = [];

  if (date) {
    parts.push(`Saved on ${date}`);
  }
  if (result && result.resumeLabel) {
    parts.push(`Resume: ${result.resumeLabel}`);
  }
  parts.push(result && result.jobTitle ? `For job: ${result.jobTitle}` : 'General feedback');

  return parts.join(' · ');
}