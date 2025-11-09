/**
 * Utility functions for generating user IDs from fullname
 */

/**
 * Slugify fullname to create a valid Firestore document ID
 * Converts Vietnamese characters, removes special chars, and ensures uniqueness
 */
export function slugifyFullname(fullname: string): string {
  if (!fullname || typeof fullname !== 'string') {
    return 'user';
  }

  return fullname
    .normalize('NFD') // Normalize to decomposed form
    .replace(/\p{Diacritic}/gu, '') // Remove diacritics (Vietnamese accents)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_') // Replace non-alphanumeric with underscore
    .replace(/^_+|_+$/g, '') // Remove leading/trailing underscores
    .replace(/_{2,}/g, '_') // Replace multiple underscores with single
    .slice(0, 120) // Firestore doc ID max length is 1500, but we limit to 120 for safety
    || 'user'; // Fallback if result is empty
}

/**
 * Ensure unique user ID by checking if it exists and appending suffix if needed
 * Note: This is a client-side helper. For server-side, use the backend function.
 */
export async function ensureUniqueUserId(
  baseId: string,
  checkExists: (id: string) => Promise<boolean>
): Promise<string> {
  let candidate = baseId || 'user';
  let suffix = 0;
  
  while (true) {
    const toCheck = suffix === 0 ? candidate : `${candidate}_${suffix}`;
    const exists = await checkExists(toCheck);
    if (!exists) return toCheck;
    suffix += 1;
    
    // Safety limit
    if (suffix > 1000) {
      return `${candidate}_${Date.now()}`;
    }
  }
}

