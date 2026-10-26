import React, { useState } from 'react';

interface NotesPanelProps {
  applicationId: string;
  initialNotes: string;
  onSaved: (notes: string) => void;
}

const NotesPanel: React.FC<NotesPanelProps> = ({ applicationId, initialNotes, onSaved }) => {
  const [text, setText] = useState(initialNotes);
  const [savedText, setSavedText] = useState(initialNotes);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Saves the given text; an empty text deletes the note.
  const saveNotes = async (newText: string) => {
    setIsSaving(true);
    setMessage('');
    setError('');

    try {
      const response = await fetch(`/api/applications/${applicationId}/notes`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ notes: newText }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.message || 'Could not save your note.');
        return;
      }

      setText(result.notes);
      setSavedText(result.notes);
      setMessage(result.message);
      onSaved(result.notes);
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="input-group">
      <label htmlFor={`notes-${applicationId}`}>Private notes (only you can see them)</label>
      <textarea
        id={`notes-${applicationId}`}
        rows={4}
        maxLength={2000}
        value={text}
        onChange={e => { setText(e.target.value); setMessage(''); }}
        placeholder="Contact names, interview questions, reminders..."
      />

      {message && <span style={{ color: '#1a7f37', fontSize: '0.85rem' }}>{message}</span>}
      {error && <span className="field-error">{error}</span>}

      <div className="form-actions">
        {savedText !== '' && (
          <button
            type="button"
            className="btn-secondary"
            disabled={isSaving}
            onClick={() => saveNotes('')}
          >
            Delete note
          </button>
        )}
        <button
          type="button"
          className="btn-primary"
          disabled={isSaving || text.trim() === savedText}
          onClick={() => saveNotes(text)}
        >
          {isSaving ? 'Saving...' : 'Save note'}
        </button>
      </div>
    </div>
  );
};

export default NotesPanel;