import { emptyRiderEarnings, type RiderEarnings } from '@drop/shared';
import { z } from 'zod';

import type { DropSupabase } from './supabase';

const tripSchema = z.object({
  tripId: z.string().min(1),
  fareKobo: z.number().int().positive(),
  dropoffLabel: z.string(),
  completedAt: z.string(),
  paymentStatus: z.string(),
  counted: z.boolean(),
});

const earningsSchema = z.object({
  todayKobo: z.number().int().nonnegative(),
  weekKobo: z.number().int().nonnegative(),
  totalKobo: z.number().int().nonnegative(),
  todayTrips: z.number().int().nonnegative(),
  weekTrips: z.number().int().nonnegative(),
  totalTrips: z.number().int().nonnegative(),
  trips: z.array(tripSchema),
});

export async function listRiderEarnings(client: DropSupabase): Promise<RiderEarnings> {
  const { data, error } = await client.rpc('list_rider_earnings');
  if (error) {
    throw new Error(error.message);
  }
  if (data == null) {
    return emptyRiderEarnings;
  }
  return earningsSchema.parse(data);
}
