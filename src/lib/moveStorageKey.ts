/** Carries what a browser saved under an old localStorage name over to the new one. */
export function moveStorageKey(from: string, to: string): void {
  try {
    const saved = localStorage.getItem(from);
    if (saved === null) return;
    if (localStorage.getItem(to) === null) localStorage.setItem(to, saved);
    localStorage.removeItem(from);
  } catch { /* storage unavailable */ }
}
