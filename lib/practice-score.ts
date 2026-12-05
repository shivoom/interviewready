import type { Feedback } from './interview';

export const SCORING_VERSION = 2;

export const scoreCriteria = [
  { key: 'relevance', label: 'Relevance', weight: 0.35 },
  { key: 'examples', label: 'Supporting detail', weight: 0.30 },
  { key: 'clarity', label: 'Clarity', weight: 0.20 },
  { key: 'structure', label: 'Structure', weight: 0.15 },
] as const;

export function criterionAverage(feedback: Feedback[], key: typeof scoreCriteria[number]['key']) {
  return feedback.reduce((sum, item) => sum + item[key], 0) / feedback.length;
}

export function practiceScore(feedback: Feedback[], demo: boolean) {
  const total = scoreCriteria.reduce((sum, { key, weight }) =>
    sum + criterionAverage(feedback, key) * (demo ? 0.25 : weight), 0);
  return Math.round(total * 20);
}
