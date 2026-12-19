import {
  isReportCategory,
  isShareToken,
  type ReportCategory,
  type ReportStatus,
} from '@drop/shared';
import { z } from 'zod';

import type { DropSupabase } from './supabase';

const shareSchema = z.object({
  token: z.string().regex(/^[0-9a-f]{32,64}$/),
  expiresAt: z.string(),
  tripId: z.string().min(1),
});

const sharedTripSchema = z.object({
  ok: z.boolean(),
  reason: z.string().optional(),
  status: z.string().optional(),
  riderName: z.string().optional(),
  plate: z.string().optional(),
  colour: z.string().optional(),
  dropoffLabel: z.string().optional(),
  pickup: z.object({ lat: z.number(), lng: z.number() }).optional(),
  dropoff: z.object({ lat: z.number(), lng: z.number() }).optional(),
  location: z
    .object({
      lat: z.number(),
      lng: z.number(),
      recordedAt: z.string(),
    })
    .nullable()
    .optional(),
  expiresAt: z.string().optional(),
  arrivedAt: z.string().nullable().optional(),
  startedAt: z.string().nullable().optional(),
  completedAt: z.string().nullable().optional(),
  cancelledAt: z.string().nullable().optional(),
});

const reportSchema = z.object({
  id: z.string().min(1),
  tripId: z.string().min(1),
  category: z.string(),
  status: z.string(),
});

const listedReportSchema = z.object({
  id: z.string().min(1),
  tripId: z.string().min(1),
  category: z.string(),
  details: z.string().nullable(),
  status: z.string(),
  createdAt: z.string(),
});

const ratingSchema = z.object({
  id: z.string().min(1),
  tripId: z.string().min(1),
  stars: z.number().int().min(1).max(5),
  tags: z.array(z.string()),
});

const historyTripSchema = z.object({
  tripId: z.string().min(1),
  status: z.string(),
  fareKobo: z.number().int().positive(),
  dropoffLabel: z.string(),
  riderName: z.string(),
  plate: z.string(),
  assignedAt: z.string(),
  completedAt: z.string().nullable(),
  cancelledAt: z.string().nullable(),
  alreadyRated: z.boolean(),
});

const deviceSchema = z.object({
  id: z.string().min(1),
  platform: z.enum(['ios', 'android', 'web']),
  notificationsEnabled: z.boolean(),
});

const notificationStateSchema = z.object({
  tripUpdates: z.boolean(),
  safetyAlerts: z.boolean(),
  devices: z.array(
    z.object({
      id: z.string().min(1),
      platform: z.string(),
      notificationsEnabled: z.boolean(),
      updatedAt: z.string(),
    }),
  ),
  pushDeliveryConfigured: z.boolean(),
});

export type TripShare = z.infer<typeof shareSchema>;
export type SharedTripView = z.infer<typeof sharedTripSchema>;
export type PassengerReport = z.infer<typeof listedReportSchema> & {
  category: ReportCategory | string;
  status: ReportStatus | string;
};
export type PassengerHistoryTrip = z.infer<typeof historyTripSchema>;
export type NotificationState = z.infer<typeof notificationStateSchema>;

async function callRpc<T>(
  client: DropSupabase,
  name: string,
  args: Record<string, unknown>,
  parse: (data: unknown) => T,
): Promise<T> {
  const { data, error } = await client.rpc(name, args);
  if (error) {
    throw new Error(error.message);
  }
  return parse(data);
}

export async function createTripShare(client: DropSupabase, tripId: string): Promise<TripShare> {
  return callRpc(client, 'create_trip_share', { p_trip_id: tripId }, (data) =>
    shareSchema.parse(data),
  );
}

export async function revokeTripShare(client: DropSupabase, token: string): Promise<void> {
  if (!isShareToken(token)) {
    throw new Error('This share link is not available.');
  }
  await callRpc(client, 'revoke_trip_share', { p_token: token }, () => undefined);
}

export async function loadSharedTrip(client: DropSupabase, token: string): Promise<SharedTripView> {
  if (!isShareToken(token)) {
    return { ok: false, reason: 'unavailable' };
  }
  return callRpc(client, 'shared_trip_view', { p_token: token }, (data) =>
    sharedTripSchema.parse(data),
  );
}

export async function submitTripReport(
  client: DropSupabase,
  tripId: string,
  category: string,
  details: string,
): Promise<z.infer<typeof reportSchema>> {
  if (!isReportCategory(category)) {
    throw new Error('Choose a report category.');
  }
  return callRpc(
    client,
    'submit_trip_report',
    { p_trip_id: tripId, p_category: category, p_details: details.trim() || null },
    (data) => reportSchema.parse(data),
  );
}

export async function submitTripRating(
  client: DropSupabase,
  tripId: string,
  stars: number,
  tags: string[],
): Promise<z.infer<typeof ratingSchema>> {
  return callRpc(
    client,
    'submit_trip_rating',
    { p_trip_id: tripId, p_stars: stars, p_tags: tags },
    (data) => ratingSchema.parse(data),
  );
}

export async function listMyTrips(client: DropSupabase): Promise<PassengerHistoryTrip[]> {
  return callRpc(client, 'list_my_trips', {}, (data) =>
    z.array(historyTripSchema).parse(data ?? []),
  );
}

export async function listMyReports(client: DropSupabase): Promise<PassengerReport[]> {
  return callRpc(client, 'list_my_reports', {}, (data) =>
    z.array(listedReportSchema).parse(data ?? []),
  );
}

export async function registerDevice(
  client: DropSupabase,
  pushToken: string,
  platform: 'ios' | 'android' | 'web',
  notificationsEnabled = true,
): Promise<z.infer<typeof deviceSchema>> {
  return callRpc(
    client,
    'register_device',
    {
      p_push_token: pushToken,
      p_platform: platform,
      p_notifications_enabled: notificationsEnabled,
    },
    (data) => deviceSchema.parse(data),
  );
}

export async function saveNotificationPreferences(
  client: DropSupabase,
  tripUpdates: boolean,
  safetyAlerts: boolean,
): Promise<void> {
  await callRpc(
    client,
    'save_notification_preferences',
    { p_trip_updates: tripUpdates, p_safety_alerts: safetyAlerts },
    () => undefined,
  );
}

export async function loadNotificationState(client: DropSupabase): Promise<NotificationState> {
  return callRpc(client, 'load_notification_state', {}, (data) =>
    notificationStateSchema.parse(data),
  );
}
