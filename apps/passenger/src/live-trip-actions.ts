import { callUrl } from '@drop/shared';

export type LiveTripActionState = {
  showPin: boolean;
  pinLocked: boolean;
  canCancel: boolean;
  canRate: boolean;
  canShare: boolean;
  canReport: boolean;
  riderCallUrl: string | null;
  supportPhone: string | null;
};

/** Live Call / Share / Report / Rating / PIN-lockout visibility for one trip. */
export function liveTripActionState(input: {
  status: string | null;
  pinLocked: boolean;
  riderPhone: string | null;
  alreadyRated: boolean;
  supportPhone: string | null;
}): LiveTripActionState {
  const status = input.status ?? 'assigned';
  const active = status === 'assigned' || status === 'arrived' || status === 'in_progress';
  return {
    showPin: status === 'assigned' || status === 'arrived',
    pinLocked: input.pinLocked,
    canCancel: active,
    canRate: status === 'completed' && !input.alreadyRated,
    canShare: active,
    canReport: status !== null,
    riderCallUrl: callUrl(input.riderPhone),
    supportPhone: input.supportPhone,
  };
}
