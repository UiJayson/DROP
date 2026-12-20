import { ninApprovalAllowed, reviewReasonError, type NinVerificationStatus } from '@drop/shared';

export function kycApproveBlocker(status: NinVerificationStatus | null | undefined): string | null {
  if (ninApprovalAllowed(status)) {
    return null;
  }
  return 'Approve only after a verified NIN or a documented manual review.';
}

export function kycRejectBlocker(reason: string): string | null {
  return reviewReasonError(reason);
}
