import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { parseStaffProfile } from './access'
import type { StaffProfile } from './access'

export type Identity = { profile: StaffProfile; wardIds: string[] }

export function useIdentity() {
  const [identity, setIdentity] = useState<Identity | null>(null)
  const [hasSession, setHasSession] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const client = supabase
    if (!client) {
      setLoading(false)
      return
    }
    let mounted = true
    let generation = 0
    const refresh = async () => {
      const currentGeneration = generation
      const isCurrent = () => mounted && currentGeneration === generation
      const { data: sessionData, error: sessionError } = await client.auth.getSession()
      if (!isCurrent()) return
      if (sessionError) {
        // Unknown session state must not expose guest-only entry pages.
        setHasSession(true)
        setError(sessionError.message)
        setIdentity(null)
        setLoading(false)
        return
      }
      if (!sessionData.session) {
        setHasSession(false)
        setIdentity(null)
        setError(null)
        setLoading(false)
        return
      }

      setHasSession(true)
      // Verify the stored session with Auth before accepting its user ID.
      const { data: userData, error: userError } = await client.auth.getUser()
      if (!isCurrent()) return
      if (userError || !userData.user) {
        setIdentity(null)
        setError(userError?.message ?? 'Your staff session could not be verified. Please sign out and try again.')
        setLoading(false)
        return
      }
      const userId = userData.user.id
      const { data: rawProfile, error: profileError } = await client
        .from('staff_profiles')
        .select('id, hospital_id, full_name, role, is_active')
        .eq('id', userId)
        .maybeSingle()
      if (!isCurrent()) return
      const profile = parseStaffProfile(rawProfile)
      if (profileError || !profile) {
        setIdentity(null)
        setError(profileError?.message ?? 'This account has no active staff profile. Ask a ward admin to grant access.')
        setLoading(false)
        return
      }

      const { data: accessRows, error: accessError } = await client
        .from('ward_access')
        .select('ward_id')
        .eq('staff_id', userId)
      if (!isCurrent()) return
      if (accessError) {
        setIdentity(null)
        setError(accessError.message)
      } else {
        setIdentity({ profile, wardIds: (accessRows ?? []).map((row) => row.ward_id) })
        setError(null)
      }
      setLoading(false)
    }

    void refresh()
    const { data: subscription } = client.auth.onAuthStateChange((event) => {
      generation += 1
      setIdentity(null)
      if (event === 'SIGNED_OUT') {
        setHasSession(false)
        setError(null)
        setLoading(false)
        return
      }
      setLoading(true)
      // Run Auth and profile queries after Supabase's synchronous callback completes.
      setTimeout(() => { if (mounted) void refresh() }, 0)
    })
    return () => { mounted = false; generation += 1; subscription.subscription.unsubscribe() }
  }, [])

  return { identity, hasSession, loading, error }
}
