import { createClient } from '@supabase/supabase-js'
import type { Remote } from './sync'

/** Loaded only when someone signs in, so visitors without an account never contact Supabase. */
export function connect(url: string, key: string, storageKey: string) {
  // PKCE keeps sign-in tokens out of the web address, where this app keeps its screens.
  const client = createClient(url, key, { auth: { flowType: 'pkce', storageKey } })

  const remote: Remote = {
    async pull() {
      const { data, error } = await client.from('saves').select('data, avoid, revision').maybeSingle()
      if (error) throw error
      return data
    },
    async insert(data, avoid) {
      const { error } = await client.from('saves').insert({ data, avoid })
      if (error?.code === '23505') return false
      if (error) throw error
      return true
    },
    async update(revision, data, avoid) {
      const { data: rows, error } = await client
        .from('saves').update({ data, avoid }).eq('revision', revision).select('revision')
      if (error) throw error
      return rows.length === 1
    },
  }

  return {
    remote,
    auth: client.auth,
    async signIn() {
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + window.location.pathname,
          queryParams: { prompt: 'select_account' },
        },
      })
      if (error) throw error
    },
    async agree(kind: 'account' | 'avoid', granted: boolean, wording: string) {
      const { error } = await client.from('consents').insert({ kind, granted, wording })
      if (error) throw error
    },
    async hasAgreed() {
      const { data, error } = await client.rpc('has_agreed', { question: 'account' })
      if (error) throw error
      return data === true
    },
    async deleteAccount() {
      const { error } = await client.rpc('delete_my_account')
      if (error) throw error
    },
  }
}
export type Connection = ReturnType<typeof connect>
