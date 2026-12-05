import { BriefcaseBusiness, RotateCcw } from 'lucide-react';
import type { SavedInterviewProfile } from '@/lib/saved-interview-profiles';

export function SavedInterviewProfiles({ profiles, onPractice }: {
  profiles: SavedInterviewProfile[];
  onPractice: (entry: SavedInterviewProfile) => void;
}) {
  return <section className="saved-positions" aria-labelledby="saved-positions-title">
    <h2 id="saved-positions-title" className="progress-history-title">Saved positions</h2>
    {profiles.length ? <ul className="session-list">
      {profiles.map(entry => <li className="panel session-row" key={entry.id}>
        <span className="session-icon"><BriefcaseBusiness size={20} aria-hidden="true" /></span>
        <div className="session-info">
          <strong>{entry.profile.role}</strong>
          <small>{entry.profile.mode} · {entry.profile.count} questions{entry.profile.experience.trim() && ' · Resume saved'}</small>
          {entry.profile.job && <small className="saved-position-description">{entry.profile.job.slice(0, 150)}{entry.profile.job.length > 150 && '…'}</small>}
        </div>
        <button type="button" className="button secondary" onClick={() => onPractice(entry)}>
          <RotateCcw size={15} aria-hidden="true" /> Practice again
          <span className="sr-only"> for {entry.profile.role}</span>
        </button>
      </li>)}
    </ul> : <p>Start an interview to save the position and resume text for next time.</p>}
  </section>;
}
