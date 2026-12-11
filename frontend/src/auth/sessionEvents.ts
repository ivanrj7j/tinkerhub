import type { Identity } from './useIdentity'

export type AuthEventAction = 'IGNORE' | 'KEEP' | 'BACKGROUND_REFRESH' | 'BLOCK_AND_REFRESH' | 'CLEAR'

export function authEventAction(event: string, currentUserId: string | null, eventUserId: string | null): AuthEventAction {
  if (event === 'INITIAL_SESSION') return 'IGNORE'
  if (event === 'SIGNED_OUT') return 'CLEAR'
  if (currentUserId && currentUserId === eventUserId) {
    if (event === 'TOKEN_REFRESHED') return 'KEEP'
    return 'BACKGROUND_REFRESH'
  }
  return 'BLOCK_AND_REFRESH'
}

export function stableIdentity(previous: Identity | null, next: Identity): Identity {
  if (!previous) return next
  const old = previous.profile
  const fresh = next.profile
  if (old.id !== fresh.id || old.hospital_id !== fresh.hospital_id || old.full_name !== fresh.full_name
    || old.role !== fresh.role || old.is_active !== fresh.is_active
    || previous.wardIds.length !== next.wardIds.length
    || !previous.wardIds.every((wardId) => next.wardIds.includes(wardId))) return next
  return previous
}
