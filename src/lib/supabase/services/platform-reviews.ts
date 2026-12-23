import type { PlatformMasjid, TaxExemptionCertificate } from '@/types';
import { getPendingTaxExemptions, getVerificationQueue } from './platform';

interface BaseReview {
  /** Unique across both kinds, and used in the page's URL. */
  key: string;
  masjidId: string;
  masjid: Pick<PlatformMasjid, 'id' | 'name' | 'area' | 'logo_url'> | null;
  /** When it started waiting. */
  since: string;
}

export type PlatformReview =
  | (BaseReview & { kind: 'verification' })
  | (BaseReview & { kind: 'certificate'; certificate: TaxExemptionCertificate });

/** Verifications and tax-exemption certificates waiting for a decision, longest waiting first. */
export async function getPlatformReviews(): Promise<PlatformReview[]> {
  const [queue, certificates] = await Promise.all([
    getVerificationQueue(),
    getPendingTaxExemptions(),
  ]);

  const reviews: PlatformReview[] = [
    ...queue.map(masjid => ({
      kind: 'verification' as const,
      key: `verification-${masjid.id}`,
      masjidId: masjid.id,
      masjid,
      since: masjid.verification?.submitted_at ?? masjid.created_at,
    })),
    ...certificates.map(({ masjid, ...certificate }) => ({
      kind: 'certificate' as const,
      key: `certificate-${certificate.id}`,
      masjidId: certificate.masjid_id,
      masjid,
      since: certificate.created_at,
      certificate,
    })),
  ];
  return reviews.sort((a, b) => Date.parse(a.since) - Date.parse(b.since));
}
