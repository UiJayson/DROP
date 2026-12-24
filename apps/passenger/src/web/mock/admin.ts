import {
  mockPassengers,
  mockReports,
  mockRiders,
  mockTrips,
  mockZones,
  type MockPassenger,
  type MockReport,
  type MockRider,
  type MockTrip,
  type MockZone,
} from './data';

export type AdminSection = 'overview' | 'trips' | 'riders' | 'passengers' | 'zones' | 'reports';

export type AdminDemoState = {
  section: AdminSection;
  trips: MockTrip[];
  riders: MockRider[];
  passengers: MockPassenger[];
  zones: MockZone[];
  reports: MockReport[];
  selectedRiderId: string | null;
  reason: string;
  notice: string | null;
  query: string;
};

export type AdminDemoAction =
  | { type: 'section'; section: AdminSection }
  | { type: 'selectRider'; id: string | null }
  | { type: 'reason'; value: string }
  | { type: 'query'; value: string }
  | { type: 'approveRider'; id: string }
  | { type: 'rejectRider'; id: string }
  | { type: 'suspendRider'; id: string }
  | { type: 'restoreRider'; id: string }
  | { type: 'toggleZone'; id: string }
  | { type: 'setMinFare'; id: string; minKobo: number }
  | { type: 'setReport'; id: string; status: MockReport['status'] }
  | { type: 'notice'; message: string | null };

function cloneRiders(): MockRider[] {
  return mockRiders.map((rider) => ({
    ...rider,
    documents: rider.documents.map((doc) => ({ ...doc })),
  }));
}

export function initialAdminDemo(): AdminDemoState {
  return {
    section: 'overview',
    trips: mockTrips.map((trip) => ({ ...trip })),
    riders: cloneRiders(),
    passengers: mockPassengers.map((person) => ({ ...person })),
    zones: mockZones.map((zone) => ({ ...zone })),
    reports: mockReports.map((report) => ({ ...report })),
    selectedRiderId:
      mockRiders.find((rider) => rider.status === 'pending')?.id ?? mockRiders[0]!.id,
    reason: '',
    notice: null,
    query: '',
  };
}

function requireReason(reason: string): string | null {
  if (reason.trim().length < 3) {
    return 'Add a short reason for this sample action.';
  }
  return null;
}

export function adminDemoReducer(state: AdminDemoState, action: AdminDemoAction): AdminDemoState {
  switch (action.type) {
    case 'section':
      return { ...state, section: action.section, notice: null };
    case 'selectRider':
      return { ...state, selectedRiderId: action.id, reason: '', notice: null };
    case 'reason':
      return { ...state, reason: action.value };
    case 'query':
      return { ...state, query: action.value };
    case 'notice':
      return { ...state, notice: action.message };
    case 'approveRider': {
      const problem = requireReason(state.reason);
      if (problem) {
        return { ...state, notice: problem };
      }
      return {
        ...state,
        riders: state.riders.map((rider) =>
          rider.id === action.id
            ? {
                ...rider,
                status: 'approved',
                documents: rider.documents.map((doc) =>
                  doc.state === 'missing' ? doc : { ...doc, state: 'approved' as const },
                ),
                note: `Sample approval: ${state.reason.trim()}`,
              }
            : rider,
        ),
        reason: '',
        notice: 'Sample KYC approval. No live rider record changed.',
      };
    }
    case 'rejectRider': {
      const problem = requireReason(state.reason);
      if (problem) {
        return { ...state, notice: problem };
      }
      return {
        ...state,
        riders: state.riders.map((rider) =>
          rider.id === action.id
            ? {
                ...rider,
                status: 'rejected',
                online: false,
                note: `Sample reject: ${state.reason.trim()}`,
              }
            : rider,
        ),
        reason: '',
        notice: 'Sample KYC rejection. No live rider record changed.',
      };
    }
    case 'suspendRider': {
      const problem = requireReason(state.reason);
      if (problem) {
        return { ...state, notice: problem };
      }
      return {
        ...state,
        riders: state.riders.map((rider) =>
          rider.id === action.id
            ? {
                ...rider,
                status: 'suspended',
                online: false,
                note: `Sample suspension: ${state.reason.trim()}`,
              }
            : rider,
        ),
        reason: '',
        notice: 'Sample suspension. No live rider was taken offline.',
      };
    }
    case 'restoreRider': {
      const problem = requireReason(state.reason);
      if (problem) {
        return { ...state, notice: problem };
      }
      return {
        ...state,
        riders: state.riders.map((rider) =>
          rider.id === action.id
            ? { ...rider, status: 'approved', note: `Sample restore: ${state.reason.trim()}` }
            : rider,
        ),
        reason: '',
        notice: 'Sample restore. No live rider record changed.',
      };
    }
    case 'toggleZone':
      return {
        ...state,
        zones: state.zones.map((zone) =>
          zone.id === action.id ? { ...zone, active: !zone.active } : zone,
        ),
        notice: 'Sample zone toggle. Live service areas are unchanged.',
      };
    case 'setMinFare':
      return {
        ...state,
        zones: state.zones.map((zone) =>
          zone.id === action.id ? { ...zone, minKobo: Math.max(20_000, action.minKobo) } : zone,
        ),
        notice: 'Sample fare rule updated on this screen only.',
      };
    case 'setReport':
      return {
        ...state,
        reports: state.reports.map((report) =>
          report.id === action.id ? { ...report, status: action.status } : report,
        ),
        notice: 'Sample report status updated. Ops was not notified.',
      };
    default:
      return state;
  }
}

export function adminOverview(state: AdminDemoState) {
  return {
    liveTrips: state.trips.filter((trip) => trip.status === 'arriving' || trip.status === 'ontrip')
      .length,
    onlineRiders: state.riders.filter((rider) => rider.online && rider.status === 'approved')
      .length,
    pendingKyc: state.riders.filter((rider) => rider.status === 'pending').length,
    openReports: state.reports.filter((report) => report.status !== 'closed').length,
  };
}
