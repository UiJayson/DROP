import { describe, expect, it } from 'vitest';

import { adminDemoReducer, adminOverview, initialAdminDemo } from './admin';

describe('admin demo service', () => {
  it('requires a reason before KYC actions and keeps them local', () => {
    let state = initialAdminDemo();
    state = adminDemoReducer(state, { type: 'approveRider', id: 'rider-3' });
    expect(state.riders.find((rider) => rider.id === 'rider-3')?.status).toBe('pending');
    expect(state.notice).toMatch(/reason/);
    state = adminDemoReducer(state, { type: 'reason', value: 'Papers match the sample plate' });
    state = adminDemoReducer(state, { type: 'approveRider', id: 'rider-3' });
    expect(state.riders.find((rider) => rider.id === 'rider-3')?.status).toBe('approved');
    expect(state.notice).toMatch(/No live rider/);
  });

  it('suspends, restores, toggles a zone, and closes a report', () => {
    let state = initialAdminDemo();
    const overview = adminOverview(state);
    expect(overview.pendingKyc).toBeGreaterThan(0);
    state = adminDemoReducer(state, { type: 'reason', value: 'Sample conduct review' });
    state = adminDemoReducer(state, { type: 'suspendRider', id: 'rider-1' });
    expect(state.riders.find((rider) => rider.id === 'rider-1')?.status).toBe('suspended');
    state = adminDemoReducer(state, { type: 'reason', value: 'Sample restore after review' });
    state = adminDemoReducer(state, { type: 'restoreRider', id: 'rider-1' });
    expect(state.riders.find((rider) => rider.id === 'rider-1')?.status).toBe('approved');
    const festacOn = state.zones.find((zone) => zone.id === 'festac')?.active;
    state = adminDemoReducer(state, { type: 'toggleZone', id: 'festac' });
    expect(state.zones.find((zone) => zone.id === 'festac')?.active).toBe(!festacOn);
    state = adminDemoReducer(state, { type: 'setReport', id: 'rep-1', status: 'closed' });
    expect(state.reports.find((report) => report.id === 'rep-1')?.status).toBe('closed');
  });
});
