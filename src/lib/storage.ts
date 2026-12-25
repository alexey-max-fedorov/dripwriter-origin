/** Storage keys used before the rename to Clankwriter, by their current name. */
const LEGACY_KEYS: Record<string, string> = {
  clankwriterSettings: "dripwriterSettings",
  clankwriterTheme: "dripwriterTheme",
  clankwriterApiMode: "dripwriterApiMode"
};

/** Reads a stored value, falling back to the one saved before the rename. */
export async function readStored<T>(key: string, fallback: T): Promise<T> {
  const legacyKey = LEGACY_KEYS[key];
  const stored = await chrome.storage.local.get(legacyKey ? [key, legacyKey] : [key]);
  return (stored[key] ?? (legacyKey && stored[legacyKey]) ?? fallback) as T;
}

/**
 * Moves pre-rename values to their current keys. The new keys are written before the
 * old ones are removed, so a concurrent readStored always finds one of them.
 */
export async function migrateLegacyStorage(): Promise<void> {
  const legacyKeys = Object.values(LEGACY_KEYS);
  const stored = await chrome.storage.local.get([...Object.keys(LEGACY_KEYS), ...legacyKeys]);
  if (!legacyKeys.some((key) => key in stored)) return;

  const moved: Record<string, unknown> = {};
  for (const [key, legacyKey] of Object.entries(LEGACY_KEYS)) {
    if (!(key in stored) && legacyKey in stored) moved[key] = stored[legacyKey];
  }
  await chrome.storage.local.set(moved);
  await chrome.storage.local.remove(legacyKeys);
}
