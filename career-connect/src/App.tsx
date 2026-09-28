import { useState } from 'react';
import ProfileManagement from './ProfileManagement';
import RecruiterProfileManagement from './RecruiterProfileManagement'; // match your actual filename/typo

function App() {
  const [view, setView] = useState<'seeker' | 'recruiter'>('seeker');

  return (
    <div>
      <div style={{ padding: '1rem', display: 'flex', gap: '1rem' }}>
        <button onClick={() => setView('seeker')}>Job Seeker View</button>
        <button onClick={() => setView('recruiter')}>Recruiter View</button>
      </div>
      {view === 'seeker' ? <ProfileManagement /> : <RecruiterProfileManagement />}
    </div>
  );
}

export default App;