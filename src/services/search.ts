import type { ProfileModel } from '../types/models';

/**
 * Returns true if every whitespace-separated token in `query` appears as a
 * case-insensitive substring in the profile's searchable fields, allowing
 * multi-word name searches to match regardless of word order.
 */
export function matchesProfileSearch(profile: ProfileModel, query: string): boolean {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;

  const haystack = [
    profile.uniqueId,
    profile.fullName,
    profile.city,
    profile.occupation,
    profile.education,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return tokens.every((token) => haystack.includes(token));
}
