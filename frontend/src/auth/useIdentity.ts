import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { parseStaffProfile } from './access'
import type { StaffProfile } from './access'

export type Identity = { profile: StaffProfile; wardIds: string[] }

export function useIdentity() {
  const [identity, setIdentity] = useState<Identity | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const client = supabase
    if (!client) {
      setLoading(false)
      return
    }
    let mounted = true
    const refresh = async () => {
      const { data: sessionData, error: sessionError } = await client.auth.getSession()
      if (!mounted) return
      if (sessionError) {
        setError(sessionError.message)
        setIdentity(null)
        setLoading(false)
        return
      }
      if (!sessionData.session) {
        setIdentity(null)
        setError(null)
        setLoading(false)
        return
      }

      const userId = sessionData.session.user.id
      const { data: rawProfile, error: profileError } = await client
        .from('staff_profiles')
        .select('id, hospital_id, full_name, role, is_active')
        .eq('id', userId)
        .maybeSingle()
      if (!mounted) return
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
      if (!mounted) return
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
    const { data: subscription } = client.auth.onAuthStateChange(() => {
      // Run Supabase queries after the auth callback completes.
      setTimeout(() => { if (mounted) void refresh() }, 0)
    })
    return () => { mounted = false; subscription.subscription.unsubscribe() }
  }, [])

  return { identity, loading, error }
}
