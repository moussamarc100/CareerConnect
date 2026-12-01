import React, { useEffect, useState } from 'react';
// @ts-ignore CSS is loaded by the bundler; TypeScript has no CSS module declaration.
import './ResumeFeedback.css';
// @ts-ignore The helper is plain JavaScript and is also tested with node --test.
import { buildFeedbackRequest, describeFeedback } from './utils/feedbackFormat.js';

interface FeedbackResult {
  aiGenerated: boolean;
  generatedAt: string;
  resumeLabel?: string;
  jobId?: string | null;
  jobTitle?: string;
  feedback: {
    content: string[];
    formatting: string[];
    keywords: string[];
  };
}

interface JobOption {
  id: string;
  title: string;
  company: string;
}

const CATEGORIES = [
  { key: 'content', title: 'Content' },
  { key: 'formatting', title: 'Formatting' },
  { key: 'keywords', title: 'Keywords' },
] as const;

interface ResumeFeedbackProps {
  resumeId?: string;
  resumeLabel?: string;
  jobId?: string;
}

const ResumeFeedback: React.FC<ResumeFeedbackProps> = ({ resumeId, resumeLabel, jobId }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingSaved, setIsLoadingSaved] = useState(true);
  const [error, setError] = useState('');
  const [result, setResult] = useState<FeedbackResult | null>(null);
  const [jobs, setJobs] = useState<JobOption[]>([]);
  const [selectedJobId, setSelectedJobId] = useState('');

  const targetJobId = jobId || selectedJobId;

  useEffect(() => {
    let cancelled = false;

    async function loadSaved() {
      try {
        const query = resumeId ? `?resumeId=${encodeURIComponent(resumeId)}` : '';
        const response = await fetch(`/api/profile/resume/feedback${query}`, { credentials: 'include' });
        if (!response.ok) {
          return;
        }
        const body = await response.json();
        if (!cancelled && body.saved) {
          setResult(body.saved as FeedbackResult);
        }
      } catch {
        return;
      } finally {
        if (!cancelled) {
          setIsLoadingSaved(false);
        }
      }
    }

    loadSaved();
    return () => {
      cancelled = true;
    };
  }, [resumeId]);

  useEffect(() => {
    if (jobId) {
      return undefined;
    }

    let cancelled = false;

    async function loadJobs() {
      try {
        const response = await fetch('/api/jobs?pageSize=50', { credentials: 'include' });
        if (!response.ok) {
          return;
        }
        const body = await response.json();
        if (!cancelled && Array.isArray(body.jobs)) {
          setJobs(body.jobs);
        }
      } catch {
        return;
      }
    }

    loadJobs();
    return () => {
      cancelled = true;
    };
  }, [jobId]);

  const requestFeedback = async () => {
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/profile/resume/feedback', {
        method: 'POST',
        credentials: 'include',
        ...buildFeedbackRequest(resumeId, targetJobId),
      });
      const body = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(
          response.status === 401
            ? 'Your session has expired. Please log in again.'
            : body.message || 'Could not get AI feedback. Please try again.'
        );
        return;
      }

      setResult(body as FeedbackResult);
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  let buttonText = 'Get AI feedback';
  if (isLoading) {
    buttonText = 'Analyzing your resume...';
  } else if (result) {
    buttonText = targetJobId ? 'Get new feedback for this job' : 'Get new feedback';
  } else if (targetJobId) {
    buttonText = 'Get AI feedback for this job';
  }

  return (
    <div className="resume-feedback">
      <div className="resume-feedback-start">
        {!jobId && jobs.length > 0 && (
          <label className="resume-feedback-job">
            <span className="sub-text">Review for a job</span>
            <select
              value={selectedJobId}
              onChange={(event) => setSelectedJobId(event.target.value)}
              disabled={isLoading}
            >
              <option value="">No specific job (general feedback)</option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title} · {job.company}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          type="button"
          className={result ? 'btn-secondary btn-small' : 'btn-primary btn-small'}
          onClick={requestFeedback}
          disabled={isLoading || isLoadingSaved}
        >
          {buttonText}
        </button>
        {!result && !isLoadingSaved && (
          <span className="sub-text">Suggestions to improve your resume before you apply.</span>
        )}
      </div>

      {isLoadingSaved && (
        <p className="sub-text" role="status">
          Loading your saved feedback...
        </p>
      )}

      {isLoading && (
        <p className="sub-text" role="status">
          This can take up to a minute.
        </p>
      )}

      {error && (
        <div className="resume-feedback-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="btn-secondary btn-small"
            onClick={requestFeedback}
            disabled={isLoading}
          >
            Try again
          </button>
        </div>
      )}

      {result && (
        <div className="resume-feedback-result">
          <div className="resume-feedback-header">
            <h3>Resume feedback{result.resumeLabel || resumeLabel ? `: ${result.resumeLabel || resumeLabel}` : ''}</h3>
            <span className="ai-badge">AI-generated</span>
          </div>

          <p className="sub-text resume-feedback-meta">{describeFeedback(result)}</p>

          {CATEGORIES.map(({ key, title }) =>
            result.feedback[key].length > 0 ? (
              <div className="resume-feedback-group" key={key}>
                <h4>{title}</h4>
                <ul>
                  {result.feedback[key].map((suggestion, index) => (
                    <li key={index}>{suggestion}</li>
                  ))}
                </ul>
              </div>
            ) : null
          )}

          <p className="sub-text">
            AI suggestions can be wrong. Check them before you change your resume. Your resume
            text{result.jobId ? ' and the job description are' : ' is'} sent to Google's Gemini service
            to create this feedback.
          </p>
        </div>
      )}
    </div>
  );
};

export default ResumeFeedback;