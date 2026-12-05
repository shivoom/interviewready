import { demoFeedback, demoQuestions, sampleProfile, type Profile } from './interview';

/** Fictional history for the first visit; never replaces existing saved practice. */
export function demoSessions(now = new Date()) {
  const examples: { mode: Profile['mode']; daysAgo: number; count: Profile['count'] }[] = [
    { mode: 'Mixed', daysAgo: 1, count: 5 },
    { mode: 'Technical', daysAgo: 3, count: 3 },
    { mode: 'Behavioral', daysAgo: 7, count: 3 },
  ];

  return examples.map(({ mode, daysAgo, count }) => {
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);
    const questions = demoQuestions({ ...sampleProfile, mode, count });
    const feedback = questions.map(question => demoFeedback(question));
    const score = Math.round(feedback.reduce((sum, item) =>
      sum + item.clarity + item.structure + item.relevance + item.examples, 0
    ) / (feedback.length * 4) * 20);

    return {
      id: `example-${mode.toLowerCase()}`,
      date: date.toISOString(),
      role: sampleProfile.role,
      mode,
      demo: true,
      questions,
      feedback,
      score,
    };
  });
}
