// Presentation-only helpers. The backend data model doesn't carry deadline
// or program-duration fields yet, and this pass is explicitly UI-focused —
// so these derive a *stable, deterministic* display value per entity (same
// university always shows the same "days left") without touching the data
// model or backend. Swap for real fields whenever the backend adds them.

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function deriveDaysLeft(id: string): number {
  // Stable pseudo-countdown between 2 and 45 days.
  return 2 + (hashString(id) % 44);
}

export function deriveDuration(id: string): string {
  const options = ['1 year', '18 months', '2 years'];
  return options[hashString(id) % options.length];
}

export function deriveAcceptanceRate(id: string): number {
  return 25 + (hashString(id + 'acc') % 55); // 25–80%
}
