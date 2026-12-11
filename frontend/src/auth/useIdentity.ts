import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { parseStaffProfile } from './access'
import type { StaffProfile } from './access'
import { authEventAction, stableIdentity } from './sessionEvents'

export type Identity = { profile: StaffProfile; wardIds: string[] }

export function useIdentity() {
  const [identity, setIdentity] = useState<Identity | null>(null)
  const [hasSession, setHasSession] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const currentUserId = useRef<string | null>(null)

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
        currentUserId.current = null
        setLoading(false)
        return
      }
      if (!sessionData.session) {
        setHasSession(false)
        setIdentity(null)
        currentUserId.current = null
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
        currentUserId.current = null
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
        currentUserId.current = null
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
        currentUserId.current = null
        setError(accessError.message)
      } else {
        currentUserId.current = userId
        const next = { profile, wardIds: (accessRows ?? []).map((row) => row.ward_id) }
        setIdentity((previous) => stableIdentity(previous, next))
        setError(null)
      }
      setLoading(false)
    }

    void refresh()
    const { data: subscription } = client.auth.onAuthStateChange((event, session) => {
      const action = authEventAction(event, currentUserId.current, session?.user?.id ?? null)
      if (action === 'IGNORE' || action === 'KEEP') return
      generation += 1
      if (action === 'CLEAR') {
        currentUserId.current = null
        setIdentity(null)
        setHasSession(false)
        setError(null)
        setLoading(false)
        return
      }
      if (action === 'BLOCK_AND_REFRESH') {
        currentUserId.current = null
        setIdentity(null)
        setLoading(true)
      }
      // Run Auth and profile queries after Supabase's synchronous callback completes.
      setTimeout(() => { if (mounted) void refresh() }, 0)
    })
    return () => { mounted = false; generation += 1; subscription.subscription.unsubscribe() }
  }, [])

  return { identity, hasSession, loading, error }
}
