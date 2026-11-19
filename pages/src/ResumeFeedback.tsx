import React, { useState } from 'react';
// @ts-ignore CSS is loaded by the bundler; TypeScript has no CSS module declaration.
import './ResumeFeedback.css';

interface FeedbackResult {
  aiGenerated: boolean;
  generatedAt: string;
  resumeLabel?: string;
  feedback: {
    content: string[];
    formatting: string[];
    keywords: string[];
  };
}

const CATEGORIES = [
  { key: 'content', title: 'Content' },
  { key: 'formatting', title: 'Formatting' },
  { key: 'keywords', title: 'Keywords' },
] as const;

// resumeId: which of the user's resumes to review. Without it the server uses the primary resume.
interface ResumeFeedbackProps {
  resumeId?: string;
  resumeLabel?: string;
}

const ResumeFeedback: React.FC<ResumeFeedbackProps> = ({ resumeId, resumeLabel }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<FeedbackResult | null>(null);

  const requestFeedback = async () => {
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/profile/resume/feedback', {
        method: 'POST',
        credentials: 'include',
        ...(resumeId
          ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resumeId }) }
          : {}),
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
    } catch (requestError) {
      setError('Could not reach the server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="resume-feedback">
      {!result && (
        <div className="resume-feedback-start">
          <button
            type="button"
            className="btn-primary btn-small"
            onClick={requestFeedback}
            disabled={isLoading}
          >
            {isLoading ? 'Analyzing your resume...' : 'Get AI feedback'}
          </button>
          <span className="sub-text">
            Suggestions to improve your resume before you apply.
          </span>
        </div>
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
            text is sent to Google's Gemini service to create this feedback.
          </p>

          <button
            type="button"
            className="btn-secondary btn-small"
            onClick={requestFeedback}
            disabled={isLoading}
          >
            {isLoading ? 'Analyzing your resume...' : 'Get new feedback'}
          </button>
        </div>
      )}
    </div>
  );
};

export default ResumeFeedback;