export const AUTO_INACTIVE_AFTER_HOURS = 5;
export const AUTO_INACTIVE_AFTER_MS = AUTO_INACTIVE_AFTER_HOURS * 60 * 60 * 1000;

// Reserved audit identity for system-generated lifecycle transitions.
// This UUID is intentionally not associated with a human spotter.
export const AUTOMATION_ACTOR_ID = '00000000-0000-0000-0000-000000000000';

export const AUTO_INACTIVE_REASON =
  'Automatically marked inactive after 5 hours without a confirmed checkpoint.';

export function getAutoInactiveCutoff(now = new Date()): string {
  return new Date(now.getTime() - AUTO_INACTIVE_AFTER_MS).toISOString();
}

export function isAutoInactiveDue(
  lastCheckpointAt: string | null | undefined,
  departureAt: string,
  now = new Date(),
): boolean {
  const anchorAt = lastCheckpointAt ?? departureAt;
  const anchorTime = new Date(anchorAt).getTime();
  return Number.isFinite(anchorTime) && now.getTime() - anchorTime >= AUTO_INACTIVE_AFTER_MS;
}
