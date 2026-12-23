import type { MasjidReport, ReportReason } from '@/types';

/** Every report on one masjid or feed item, newest first. */
export interface ReportGroup {
  key: string;
  kind: MasjidReport['target_kind'];
  targetId: string;
  masjidId: string;
  masjid: MasjidReport['masjid'];
  reports: MasjidReport[];
}

export const groupReports = (reports: MasjidReport[]): ReportGroup[] => {
  const groups = new Map<string, ReportGroup>();
  for (const report of reports) {
    const key = `${report.target_kind}:${report.target_id}`;
    const group = groups.get(key);
    if (group) group.reports.push(report);
    else
      groups.set(key, {
        key,
        kind: report.target_kind,
        targetId: report.target_id,
        masjidId: report.masjid_id,
        masjid: report.masjid,
        reports: [report],
      });
  }
  return [...groups.values()];
};

/** Most common reason first. */
export const reasonCounts = (reports: MasjidReport[]) => {
  const counts = new Map<ReportReason, number>();
  for (const r of reports) counts.set(r.reason, (counts.get(r.reason) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
};
