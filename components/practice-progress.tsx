'use client';

import { useState } from 'react';
import { criterionAverage, scoreCriteria, SCORING_VERSION } from '@/lib/practice-score';
import type { Feedback } from '@/lib/interview';

type Session = {
  id: string;
  role: string;
  mode: string;
  date: string;
  demo: boolean;
  feedback: Feedback[];
  score: number;
  scoringVersion?: number;
};

const signed = (value: number) => value > 0 ? `+${value}` : String(value);
const dateLabel = (date: string) => new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export function PracticeProgress({ sessions }: { sessions: Session[] }) {
  const [selection, setSelection] = useState('');
  const completed = sessions.filter(session => !session.id.startsWith('example-'));
  const groups = new Map<string, Session[]>();
  for (const session of [...completed].sort((a, b) => b.date.localeCompare(a.date))) {
    if (session.demo || session.scoringVersion !== SCORING_VERSION || session.feedback.length < 3) continue;
    const key = JSON.stringify([session.role.trim().toLowerCase(), session.mode, session.feedback.length]);
    const group = groups.get(key) ?? [];
    group.push(session);
    groups.set(key, group);
  }

  const key = groups.has(selection) ? selection : groups.keys().next().value;
  const history = key ? groups.get(key) ?? [] : [];
  const latest = history[0];
  const first = history.at(-1);
  const hasTrend = first && latest && history.length > 1;

  return <section className="panel progress-insights" aria-labelledby="progress-insights-title">
    <h2 id="progress-insights-title">Practice statistics</h2>
    <dl className="progress-stats">
      <div><dt>Sessions completed</dt><dd>{completed.length}</dd></div>
      <div><dt>Answers practiced</dt><dd>{completed.reduce((count, session) => count + session.feedback.length, 0)}</dd></div>
      <div><dt>Live sessions</dt><dd>{completed.filter(session => !session.demo).length}</dd></div>
    </dl>
    <h3>Score trend</h3>
    <p>Trends use saved live interviews with the current rubric and match the role, interview type, and question count.</p>
    {latest && <label className="progress-filter">
      <span>Compare interviews</span>
      <select value={key} onChange={event => setSelection(event.target.value)}>
        {[...groups].map(([value, [session]]) => <option key={value} value={value}>
          {session.role} · {session.mode} · {session.feedback.length} questions
        </option>)}
      </select>
    </label>}
    {latest && first ? <>
      <dl className="progress-stats">
        <div><dt>Latest score</dt><dd>{latest.score}<small> / 100</small></dd></div>
        <div><dt>Best saved score</dt><dd>{Math.max(...history.map(session => session.score))}<small> / 100</small></dd></div>
        <div><dt>Change since first saved</dt><dd>{hasTrend ? `${signed(latest.score - first.score)} pts` : '—'}</dd></div>
      </dl>
      {hasTrend ? <>
        <ol className="progress-score-list" aria-label="Scores from oldest to newest">
          {[...history].reverse().map((session, index) => <li key={session.id}>
            <span><time dateTime={session.date}>{dateLabel(session.date)}</time> · Session {index + 1}</span>
            <div className="metric-track" aria-hidden="true"><span style={{ width: `${session.score}%` }} /></div>
            <strong>{session.score}</strong>
          </li>)}
        </ol>
        <table className="progress-rubric">
          <caption>Skill changes since first saved session</caption>
          <thead><tr><th scope="col">Skill</th><th scope="col">First</th><th scope="col">Latest</th><th scope="col">Change</th></tr></thead>
          <tbody>{scoreCriteria.map(({ key, label }) => {
            const start = criterionAverage(first.feedback, key);
            const end = criterionAverage(latest.feedback, key);
            return <tr key={key}>
              <th scope="row">{label}</th><td>{start.toFixed(1)}</td><td>{end.toFixed(1)}</td><td>{signed(Number((end - start).toFixed(1)))}</td>
            </tr>;
          })}</tbody>
        </table>
      </> : <p>Complete another matching live interview to see your score and skill changes.</p>}
    </> : <p>Complete a live interview to establish your baseline. Demo sessions count toward practice activity.</p>}
  </section>;
}
