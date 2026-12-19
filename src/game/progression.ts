export type PortalProgression = 'advance-to-level-two' | 'complete-game';

/**
 * Level 1's portal starts the next environment; Level 2's portal completes
 * the current two-level campaign. Future levels can extend this decision.
 */
export function getPortalProgression(level: number): PortalProgression {
  return level < 2 ? 'advance-to-level-two' : 'complete-game';
}
