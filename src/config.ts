/** The visible name. Change it in `.env`, and nowhere else. */
export const APP_NAME: string = import.meta.env.VITE_APP_NAME ?? "What's Cookin"

/**
 * Switches for features that are confirmed but must not show yet.
 * `lowestCost` waits for dated shop prices and arrives in the second pull request.
 */
export const FEATURES = { lowestCost: false } as const
