import { z } from 'zod';
import { createPracticeId } from './practice-id';
import { profileSchema, type Profile } from './interview';

export const SAVED_PROFILES_KEY = 'interviewready.profiles.v1';
const savedProfileSchema = z.object({
  id: z.string(),
  date: z.string().datetime(),
  profile: profileSchema,
  demo: z.boolean(),
});

export type SavedInterviewProfile = z.infer<typeof savedProfileSchema>;

export function readInterviewProfiles(storage: Storage): SavedInterviewProfile[] {
  const stored = storage.getItem(SAVED_PROFILES_KEY);
  const data: unknown = stored === null ? [] : JSON.parse(stored);
  if (!Array.isArray(data)) return [];
  return data.flatMap(item => {
    const result = savedProfileSchema.safeParse(item);
    return result.success ? [result.data] : [];
  }).slice(0, 30);
}

export function saveInterviewProfile(storage: Storage, profile: Profile, demo: boolean) {
  const current = profileSchema.parse(profile);
  const profiles = readInterviewProfiles(storage);
  const previous = profiles.find(({ profile: saved }) =>
    saved.role.toLowerCase() === current.role.toLowerCase() &&
    saved.job === current.job && saved.mode === current.mode && saved.count === current.count
  );
  const entry = {
    id: previous?.id ?? createPracticeId(),
    date: new Date().toISOString(),
    profile: current,
    demo,
  };
  const updated = [entry, ...profiles.filter(item => item.id !== entry.id)].slice(0, 30);
  storage.setItem(SAVED_PROFILES_KEY, JSON.stringify(updated));
  return updated;
}
