/** Comparison is an active-work queue, not an archive. Date-only deadlines
 * remain valid through that calendar day (same UTC day convention as alerts). */
export const SHIP_RFQ_CLOSED_STATUSES = ['awarded', 'expired', 'cancelled', 'rejected'] as const;

export function isShipRfqActive(
  rfq: { status: string; deadline?: string | null },
  today = new Date().toISOString().slice(0, 10),
): boolean {
  if (SHIP_RFQ_CLOSED_STATUSES.some(status => status === rfq.status)) return false;
  const deadline = rfq.deadline?.slice(0, 10);
  return !deadline || deadline >= today;
}
