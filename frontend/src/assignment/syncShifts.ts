import { supabase } from '../lib/supabase'
import { assertShiftSyncResult } from './shiftSchedule'

export async function syncWardShifts(wardId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured')
  const result = await supabase.rpc('sync_ward_shifts', { p_ward_id: wardId })
  assertShiftSyncResult(result.error)
}
