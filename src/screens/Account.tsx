import { useState } from 'react'
import { APP_NAME, LEGAL } from '../config'
import type { Account as AccountApi } from '../sync/useAccount'
import { Foot, Title } from '../ui/bits'
import type { ScreenProps } from './shared'

const STATUS = {
  out: '',
  working: 'Saving…',
  saved: 'Everything is saved.',
  offline: 'Not saved to your account yet. Your entries are on this device, and I’ll try again.',
}
const AVOID_CONSENT =
  'Also save my foods to avoid to my account. I understand this list may suggest things about my health or religion. I can turn this off at any time, and the saved copy will be deleted.'

/** Google's own mark, as its sign-in button rules ask. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

export function Account({ state, go, account }: ScreenProps & { account: AccountApi }) {
  return account.email === null
    ? <SignIn {...{ go, account }} again={state.sync?.email} />
    : <SignedIn {...{ go, account }} savesAvoid={state.sync?.avoid != null} />
}

function SignIn({ go, account, again }: { go: ScreenProps['go']; account: AccountApi; again?: string }) {
  const [agreed, setAgreed] = useState(false)
  const [avoid, setAvoid] = useState(false)
  const [asked, setAsked] = useState(false)
  const waiting = account.status === 'working'
  return (
    <>
      <div className="body">
        <Title>{waiting ? 'Signing you in…' : again ? 'Sign in again' : 'Keep your kitchen with you'}</Title>
        {again
          ? <p>You were signed in as {again}. Sign in again to keep saving. What’s on this device is still here.</p>
          : <p>Sign in to see your fridge, numbers and meals on your other devices. What’s already on this device comes with you. You don’t need an account to use {APP_NAME}.</p>}
        <label className="switch">
          <input type="checkbox" checked={agreed} aria-invalid={asked && !agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>
            I am 18 or older. I agree that {APP_NAME} may store my email, Google account ID, fridge list, macro
            targets, meals and notes, so I can use them on other devices.
          </span>
        </label>
        <button className="link" onClick={() => go('privacy')}>Read the privacy notice</button>
        <label className="switch">
          <input type="checkbox" checked={avoid} onChange={(e) => setAvoid(e.target.checked)} />
          <span>{AVOID_CONSENT} <b>(Optional)</b></span>
        </label>
        <p className="error" role="alert">{asked && !agreed ? 'Please tick the first box to sign in.' : account.problem}</p>
      </div>
      <Foot>
        <button className="google" disabled={waiting} onClick={() => (agreed ? void account.signIn(avoid) : setAsked(true))}>
          <GoogleMark /> Sign in with Google
        </button>
      </Foot>
    </>
  )
}

function SignedIn({ go, account, savesAvoid }: { go: ScreenProps['go']; account: AccountApi; savesAvoid: boolean }) {
  const [ask, setAsk] = useState<'leave' | 'delete' | null>(null)
  const [busy, setBusy] = useState(false)
  // Shows the tap at once. The saved answer takes over when saving has finished.
  const [tapped, setTapped] = useState<boolean | null>(null)
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    await action()
    setBusy(false)
  }
  return (
    <>
      <div className="body">
        <Title>Your account</Title>
        <p>Signed in as <b>{account.email}</b></p>
        <p className="small" role="status">{STATUS[account.status]}</p>
        <label className="switch">
          <input type="checkbox" checked={tapped ?? savesAvoid} disabled={busy} onChange={(e) => {
            const on = e.target.checked
            setTapped(on)
            void run(() => account.setSaveAvoid(on)).then(() => setTapped(null))
          }} />
          <span className="small">{AVOID_CONSENT}</span>
        </label>
        <p className="error" role="alert">{account.problem}</p>
        <button className="second" disabled={busy} onClick={() => void run(async () => !(await account.signOut()) && setAsk('leave'))}>Sign out</button>
        <p className="small">Signing out removes your entries from this device. They stay in your account.</p>
        {ask === 'leave' && (
          <div className="panel warn stack" role="alert">
            <p>Your latest changes aren’t in your account yet. If you sign out now, they’ll be lost.</p>
            <div className="two">
              <button className="second" onClick={() => setAsk(null)}>Stay</button>
              <button className="second" disabled={busy} onClick={() => void run(() => account.signOut(true))}>Sign out anyway</button>
            </div>
          </div>
        )}
        <button className="link" onClick={() => go('privacy')}>Read the privacy notice</button>
        {ask !== 'delete'
          ? <button className="link" onClick={() => setAsk('delete')}>Delete my account and data</button>
          : (
            <div className="panel warn stack" role="group" aria-label="Delete my account">
              <p>
                This permanently deletes your account and everything saved in it. Entries on this device are deleted
                too. Backup copies are removed within {LEGAL.backupDays} days. This cannot be undone.
              </p>
              <div className="two">
                <button className="second" onClick={() => setAsk(null)}>Keep it</button>
                <button className="second" disabled={busy} onClick={() => void run(account.deleteAccount)}>Delete my account and data</button>
              </div>
            </div>
          )}
      </div>
      <Foot><button className="cta" onClick={() => go('fridge')}>Back to my fridge</button></Foot>
    </>
  )
}

export function Privacy({ go }: Pick<ScreenProps, 'go'>) {
  const draft = !LEGAL.operator || !LEGAL.email
  return (
    <>
      <div className="body">
        <Title>Privacy notice</Title>
        {draft && <p className="panel warn small">This is a draft for private testing. A lawyer hasn’t reviewed it yet.</p>}
        <p className="small">Updated {LEGAL.updated}</p>
        <p>{APP_NAME} is run by {LEGAL.operator ?? '[legal name]'}. Contact our data protection officer at {LEGAL.email ?? '[email]'}.</p>
        <p><b>Without an account:</b> what you enter stays on this device.</p>
        <div>
          <p><b>With an account, we store:</b></p>
          <ul className="bullets">
            <li>your email and Google account ID, plus the name and picture link Google sends</li>
            <li>your fridge list, macro targets, meals, cooking results and notes</li>
            <li>your foods to avoid, only if you agree separately</li>
            <li>when you agreed, and to which wording</li>
          </ul>
        </div>
        <p>Please don’t put medical details in your notes. Your answer to the safety question stays on your device.</p>
        <p><b>Why:</b> to sign you in, sync your entries and keep your account secure. We don’t sell your data, show ads or use analytics.</p>
        <p><b>Who handles it:</b> Google provides sign-in, Supabase stores account data in Singapore, and Vercel runs the site. They may process some data, such as technical logs, outside Singapore. We require comparable protection.</p>
        <p><b>How we protect it:</b> data is encrypted in transit, and each account can open only its own record.</p>
        <p><b>How long:</b> until you delete your account. Backup copies are removed within {LEGAL.backupDays} days.</p>
        <p><b>Your choices:</b> you can see and change your entries, stop saving foods to avoid, or delete your account on the Account screen. You can also email us to access or correct your data, or withdraw consent. We aim to reply within 30 days.</p>
        <p>Accounts are for people aged 18 or older. We’ll tell you before making important changes to this notice.</p>
      </div>
      <Foot><button className="cta" onClick={() => go('account')}>Back</button></Foot>
    </>
  )
}
