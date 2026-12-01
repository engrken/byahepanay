import { NextResponse } from 'next/server';
import { handleSchedule } from '@vercel/schedules';
import { getDb } from '@/lib/db';
import {
  AUTOMATION_ACTOR_ID,
  AUTO_INACTIVE_REASON,
  getAutoInactiveCutoff,
} from '@/lib/trip-inactivity';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const runScheduledInactivation = handleSchedule(async () => {
  const sql = getDb();
  if (!sql) throw new Error('BiyahePanay database is unavailable.');

  const cutoff = getAutoInactiveCutoff();
  const rows = await sql`
    with eligible as (
      select id
      from public.trips
      where status = 'active'
        and coalesce(last_checkpoint_at, departure_at) <= ${cutoff}::timestamptz
      for update skip locked
    ),
    deactivated as (
      update public.trips as trip
      set status = 'inactive',
          inactive_at = now(),
          inactive_by_spotter_id = ${AUTOMATION_ACTOR_ID}::uuid,
          inactive_reason = ${AUTO_INACTIVE_REASON}
      from eligible
      where trip.id = eligible.id
        and trip.status = 'active'
        and coalesce(trip.last_checkpoint_at, trip.departure_at) <= ${cutoff}::timestamptz
      returning trip.id
    ),
    audited as (
      insert into public.trip_status_events
        (trip_id, previous_status, new_status, reason, actor_spotter_id)
      select id, 'active', 'inactive', ${AUTO_INACTIVE_REASON}, ${AUTOMATION_ACTOR_ID}::uuid
      from deactivated
      returning trip_id
    )
    select count(*)::int as deactivated_count from audited
  `;

  console.info('BiyahePanay scheduled trip inactivation completed', {
    deactivatedCount: Number(rows[0]?.deactivated_count ?? 0),
    cutoff,
  });
});

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return runScheduledInactivation(request);
}
