/** The visible name. Change it in `.env`, and nowhere else. */
export const APP_NAME: string = import.meta.env.VITE_APP_NAME ?? "What's Cookin"

/**
 * Switches for features that are confirmed but must not show yet.
 * `lowestCost` waits for dated shop prices and arrives in the second pull request.
 */
export const FEATURES = { lowestCost: false } as const

const url: string | undefined = import.meta.env.VITE_SUPABASE_URL
const key: string | undefined = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
/**
 * Where optional accounts are kept, or null to run without them. Both values
 * are public by design. A secret key must never be used here.
 */
export const ACCOUNT = url && key ? { url: url.trim(), key: key.trim() } : null

/** Change this whenever the consent wording changes. It is stored with each consent. */
export const CONSENT_WORDING = 'draft-2026-12-25'

/** Filled in before the public launch. Until then the notice says that it is a draft. */
export const LEGAL: { operator: string | null; email: string | null; updated: string; backupDays: number } = {
  operator: null,
  email: null,
  updated: '25 December 2026',
  /** Supabase Pro keeps daily backups for 7 days. The free plan keeps none. */
  backupDays: 7,
}
