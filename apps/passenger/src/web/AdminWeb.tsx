import { formatNaira } from '@drop/shared';
import { useReducer } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import { fontStyle } from '../v2/chrome';
import { v2Color, v2Layout, v2Radius, v2Size } from '../v2/tokens';
import { adminDemoReducer, adminOverview, initialAdminDemo, type AdminSection } from './mock/admin';
import { goWebSurface } from './surface';
import { WebCard, WebPill } from './ui';

const SECTIONS: { id: AdminSection; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'trips', label: 'Live trips' },
  { id: 'riders', label: 'Riders' },
  { id: 'passengers', label: 'Passengers' },
  { id: 'zones', label: 'Zones & fares' },
  { id: 'reports', label: 'Reports' },
];

export function AdminWeb() {
  const { width } = useWindowDimensions();
  const wide = width >= v2Layout.bpTablet;
  const [state, dispatch] = useReducer(adminDemoReducer, undefined, initialAdminDemo);
  const overview = adminOverview(state);
  const selected = state.riders.find((rider) => rider.id === state.selectedRiderId) ?? null;
  const needle = state.query.trim().toLowerCase();

  return (
    <View style={styles.root} testID="web-admin">
      <ScrollView contentContainerStyle={[styles.page, wide && styles.pageWide]}>
        <Pressable
          accessibilityRole="button"
          testID="web-surface-passenger"
          onPress={() => goWebSurface('passenger')}
          style={styles.back}
        >
          <Text style={fontStyle('label', 'semibold')}>Passenger</Text>
        </Pressable>
        <Text style={styles.kicker}>Ops demo</Text>
        <Text style={fontStyle('display', 'semibold')}>Operations, sample only</Text>
        <Text style={styles.lead}>
          KYC, trips, zones, and reports here do not touch the live admin portal or the database.
        </Text>
        <View style={styles.tabs}>
          {SECTIONS.map((item) => (
            <WebPill
              key={item.id}
              label={item.label}
              testID={`admin-nav-${item.id}`}
              selected={state.section === item.id}
              onPress={() => dispatch({ type: 'section', section: item.id })}
            />
          ))}
        </View>
        {state.notice ? (
          <Pressable
            testID="admin-notice"
            onPress={() => dispatch({ type: 'notice', message: null })}
            style={styles.notice}
          >
            <Text style={fontStyle('label', 'medium', v2Color.onInk)}>{state.notice}</Text>
          </Pressable>
        ) : null}

        {state.section === 'overview' ? (
          <View style={[styles.metrics, wide && styles.metricsWide]} testID="admin-overview">
            <Metric label="Live sample trips" value={String(overview.liveTrips)} />
            <Metric label="Online sample riders" value={String(overview.onlineRiders)} />
            <Metric label="Pending KYC" value={String(overview.pendingKyc)} />
            <Metric label="Open reports" value={String(overview.openReports)} />
          </View>
        ) : null}

        {state.section === 'trips' ? (
          <View testID="admin-trips" style={styles.stack}>
            {state.trips.map((trip) => (
              <WebCard key={trip.id} testID={`admin-trip-${trip.id}`}>
                <Text style={fontStyle('headline', 'semibold')}>
                  {trip.pickup} → {trip.dropoff}
                </Text>
                <Text style={styles.meta}>
                  {trip.passenger} · {trip.rider} · {trip.plate}
                </Text>
                <Text style={styles.meta}>
                  {trip.status} · {formatNaira(trip.fareKobo)} · {trip.when}
                </Text>
              </WebCard>
            ))}
          </View>
        ) : null}

        {state.section === 'riders' ? (
          <View style={[styles.grid, wide && styles.gridWide]} testID="admin-riders">
            <View style={styles.stack}>
              {state.riders.map((rider) => (
                <Pressable
                  key={rider.id}
                  testID={`admin-rider-${rider.id}`}
                  onPress={() => dispatch({ type: 'selectRider', id: rider.id })}
                >
                  <WebCard selected={rider.id === state.selectedRiderId}>
                    <Text style={fontStyle('headline', 'semibold')}>{rider.name}</Text>
                    <Text style={styles.meta}>
                      {rider.plate} · {rider.status} · {rider.online ? 'online' : 'offline'}
                    </Text>
                  </WebCard>
                </Pressable>
              ))}
            </View>
            {selected ? (
              <WebCard testID="admin-rider-detail">
                <Text style={fontStyle('title', 'semibold')}>{selected.name}</Text>
                <Text style={styles.meta}>
                  {selected.phoneMasked} · {selected.zone}
                </Text>
                <Text style={styles.lead}>{selected.note}</Text>
                {selected.documents.map((doc) => (
                  <Text key={doc.id} style={styles.meta}>
                    {doc.label}: {doc.state}
                  </Text>
                ))}
                <TextInput
                  accessibilityLabel="Action reason"
                  testID="admin-reason"
                  value={state.reason}
                  onChangeText={(value) => dispatch({ type: 'reason', value })}
                  placeholder="Reason for this sample action"
                  placeholderTextColor={v2Color.textTertiary}
                  style={styles.field}
                />
                <View style={styles.tabs}>
                  <WebPill
                    label="Approve KYC"
                    testID="admin-approve"
                    onPress={() => dispatch({ type: 'approveRider', id: selected.id })}
                  />
                  <WebPill
                    label="Reject KYC"
                    testID="admin-reject"
                    onPress={() => dispatch({ type: 'rejectRider', id: selected.id })}
                  />
                  <WebPill
                    label="Suspend"
                    testID="admin-suspend"
                    tone="danger"
                    onPress={() => dispatch({ type: 'suspendRider', id: selected.id })}
                  />
                  <WebPill
                    label="Restore"
                    testID="admin-restore"
                    onPress={() => dispatch({ type: 'restoreRider', id: selected.id })}
                  />
                </View>
              </WebCard>
            ) : null}
          </View>
        ) : null}

        {state.section === 'passengers' ? (
          <View testID="admin-passengers" style={styles.stack}>
            <TextInput
              accessibilityLabel="Search passengers"
              testID="admin-passenger-search"
              value={state.query}
              onChangeText={(value) => dispatch({ type: 'query', value })}
              placeholder="Search sample passengers"
              placeholderTextColor={v2Color.textTertiary}
              style={styles.field}
            />
            {state.passengers
              .filter((person) =>
                needle
                  ? `${person.name} ${person.phoneMasked}`.toLowerCase().includes(needle)
                  : true,
              )
              .map((person) => (
                <WebCard key={person.id} testID={`admin-passenger-${person.id}`}>
                  <Text style={fontStyle('headline', 'semibold')}>{person.name}</Text>
                  <Text style={styles.meta}>
                    {person.phoneMasked} · {person.trips} sample trips · {person.status}
                  </Text>
                </WebCard>
              ))}
          </View>
        ) : null}

        {state.section === 'zones' ? (
          <View testID="admin-zones" style={styles.stack}>
            {state.zones.map((zone) => (
              <WebCard key={zone.id} testID={`admin-zone-${zone.id}`}>
                <Text style={fontStyle('headline', 'semibold')}>{zone.name}</Text>
                <Text style={styles.meta}>
                  {zone.active ? 'Active in this demo' : 'Inactive in this demo'} · min{' '}
                  {formatNaira(zone.minKobo)} · {formatNaira(zone.perKmKobo)} / km
                </Text>
                <View style={styles.tabs}>
                  <WebPill
                    label={zone.active ? 'Set inactive' : 'Set active'}
                    testID={`admin-zone-toggle-${zone.id}`}
                    onPress={() => dispatch({ type: 'toggleZone', id: zone.id })}
                  />
                  <WebPill
                    label="Raise min fare"
                    testID={`admin-zone-fare-${zone.id}`}
                    onPress={() =>
                      dispatch({ type: 'setMinFare', id: zone.id, minKobo: zone.minKobo + 5_000 })
                    }
                  />
                </View>
              </WebCard>
            ))}
          </View>
        ) : null}

        {state.section === 'reports' ? (
          <View testID="admin-reports" style={styles.stack}>
            {state.reports.map((report) => (
              <WebCard key={report.id} testID={`admin-report-${report.id}`}>
                <Text style={fontStyle('headline', 'semibold')}>{report.category}</Text>
                <Text style={styles.meta}>
                  {report.from} · {report.tripId} · {report.status}
                </Text>
                <Text style={styles.lead}>{report.details}</Text>
                <View style={styles.tabs}>
                  <WebPill
                    label="Reviewing"
                    testID={`admin-report-review-${report.id}`}
                    onPress={() =>
                      dispatch({ type: 'setReport', id: report.id, status: 'reviewing' })
                    }
                  />
                  <WebPill
                    label="Close"
                    testID={`admin-report-close-${report.id}`}
                    onPress={() => dispatch({ type: 'setReport', id: report.id, status: 'closed' })}
                  />
                </View>
              </WebCard>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <WebCard>
      <Text style={styles.kicker}>{label}</Text>
      <Text style={fontStyle('display', 'semibold')}>{value}</Text>
    </WebCard>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: v2Color.canvas },
  page: {
    padding: 20,
    paddingBottom: 48,
    gap: 12,
    maxWidth: v2Layout.container,
    width: '100%',
    alignSelf: 'center',
  },
  pageWide: { paddingHorizontal: 32 },
  back: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
  },
  kicker: {
    ...fontStyle('caption', 'semibold', v2Color.textSecondary),
    letterSpacing: 0,
  },
  lead: { ...fontStyle('body', 'regular', v2Color.textSecondary), marginTop: 4 },
  meta: { ...fontStyle('caption', 'regular', v2Color.textSecondary) },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 },
  metrics: { gap: 12 },
  metricsWide: { flexDirection: 'row', flexWrap: 'wrap' },
  stack: { gap: 12 },
  grid: { gap: 16 },
  gridWide: { flexDirection: 'row', alignItems: 'flex-start' },
  notice: { backgroundColor: v2Color.ink, borderRadius: v2Radius.md, padding: 12 },
  field: {
    minHeight: v2Size.input,
    borderRadius: v2Radius.sm,
    borderWidth: 1,
    borderColor: v2Color.line,
    backgroundColor: v2Color.bg,
    paddingHorizontal: 13,
    marginTop: 8,
    ...fontStyle('body', 'medium'),
  },
});
