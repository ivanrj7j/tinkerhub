export type CoverStatus = 'OPEN' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED' | 'EXPIRED'
export type CoverRequest = {
  id: string
  taskId: string
  requestedBy: string
  requesterName: string
  recipientId: string
  recipientName: string
  requestedAt: string
  expiresAt: string
  respondedAt: string | null
  status: CoverStatus
  emergency: boolean
  reason: string | null
}
