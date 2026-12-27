/** Approved sources are frozen until EXIMERA explicitly revokes/reopens the
 * report. Separate from the report router to avoid workflow import cycles. */
import { getInspectionStore, SQLiteStore } from "./database";
export function approvedReportLocksSources(workOrderId: string): boolean {
  const s = getInspectionStore();
  return (
    s instanceof SQLiteStore &&
    !!s.db
      .prepare(
        "SELECT id FROM inspection_reports WHERE work_order_id=? AND managed_v7=1 AND status='approved' AND deleted_at IS NULL",
      )
      .get(workOrderId)
  );
}
