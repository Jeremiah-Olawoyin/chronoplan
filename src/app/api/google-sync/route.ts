import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { query, queryOne, withTransaction } from "@/lib/db";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

interface GoogleCalendarEvent {
  id: string;
  summary?: string;
  description?: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  status?: string;
}

interface AccountRow {
  access_token: string | null;
  refresh_token: string | null;
  expires_at: number | null;
}

async function getGoogleTokens(userId: string): Promise<AccountRow | null> {
  return queryOne<AccountRow>(
    `SELECT access_token, refresh_token, expires_at
     FROM accounts
     WHERE user_id = $1 AND provider = 'google'`,
    [userId]
  );
}

async function refreshAccessToken(refreshToken: string): Promise<string | null> {
  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID ?? "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });

    if (!res.ok) return null;
    const data = await res.json();
    return data.access_token ?? null;
  } catch {
    return null;
  }
}

// POST /api/google-sync — import events from Google Calendar
export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id: string }).id;

  try {
    const account = await getGoogleTokens(userId);
    if (!account?.access_token) {
      return NextResponse.json(
        { error: "Google Calendar not connected. Please authenticate via Settings." },
        { status: 400 }
      );
    }

    let accessToken = account.access_token;

    // Refresh token if expired
    const isExpired = account.expires_at
      ? account.expires_at * 1000 < Date.now()
      : false;

    if (isExpired && account.refresh_token) {
      const newToken = await refreshAccessToken(account.refresh_token);
      if (!newToken) {
        return NextResponse.json(
          { error: "Google sync paused. Access token expired — please re-authenticate." },
          { status: 401 }
        );
      }
      accessToken = newToken;
      // Persist refreshed token
      await query(
        `UPDATE accounts SET access_token = $1 WHERE user_id = $2 AND provider = 'google'`,
        [newToken, userId]
      );
    }

    // Fetch events from Google Calendar API for the next 30 days
    const timeMin = new Date().toISOString();
    const timeMax = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const gcalRes = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?` +
        new URLSearchParams({
          timeMin,
          timeMax,
          singleEvents: "true",
          orderBy: "startTime",
          maxResults: "250",
        }),
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (!gcalRes.ok) {
      const errBody = await gcalRes.json();
      console.error("[Google Calendar API Error]", errBody);
      return NextResponse.json(
        { error: "Google Calendar API request failed.", details: errBody },
        { status: gcalRes.status }
      );
    }

    const gcalData = await gcalRes.json();
    const googleEvents: GoogleCalendarEvent[] = gcalData.items ?? [];

    // Filter out cancelled events and all-day events (no dateTime)
    const validEvents = googleEvents.filter(
      (e) => e.status !== "cancelled" && e.start.dateTime && e.end.dateTime
    );

    let imported = 0;
    let updated = 0;

    await withTransaction(async (client) => {
      for (const event of validEvents) {
        const startTime = event.start.dateTime!;
        const endTime = event.end.dateTime!;
        const title = event.summary ?? "Google Calendar Event";
        const description = event.description ?? null;

        const result = await client.query(
          `INSERT INTO fixed_events
             (user_id, title, description, start_time, end_time, is_google_synced, google_event_id)
           VALUES ($1, $2, $3, $4, $5, TRUE, $6)
           ON CONFLICT (google_event_id) DO UPDATE SET
             title       = EXCLUDED.title,
             description = EXCLUDED.description,
             start_time  = EXCLUDED.start_time,
             end_time    = EXCLUDED.end_time
           RETURNING (xmax = 0) AS is_insert`,
          [userId, title, description, startTime, endTime, event.id]
        );

        if (result.rows[0]?.is_insert) imported++;
        else updated++;
      }
    });

    return NextResponse.json({
      message: `Google Calendar synced: ${imported} imported, ${updated} updated.`,
      imported,
      updated,
      total: validEvents.length,
    });
  } catch (err) {
    console.error("[POST /api/google-sync]", err);
    return NextResponse.json({ error: "Google Calendar sync failed." }, { status: 500 });
  }
}

// POST /api/google-sync/export — push scheduled tasks to Google Calendar
export async function PUT() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id: string }).id;

  try {
    const account = await getGoogleTokens(userId);
    if (!account?.access_token) {
      return NextResponse.json({ error: "Google Calendar not connected." }, { status: 400 });
    }

    const tasks = await query<{
      id: string;
      title: string;
      description: string | null;
      scheduled_start_time: string;
      scheduled_end_time: string;
    }>(
      `SELECT id, title, description, scheduled_start_time, scheduled_end_time
       FROM tasks
       WHERE user_id = $1 AND status = 'SCHEDULED'
         AND scheduled_start_time IS NOT NULL`,
      [userId]
    );

    let exported = 0;

    for (const task of tasks) {
      const body = {
        summary: `[ChronoPlan] ${task.title}`,
        description: task.description ?? "Scheduled by ChronoPlan",
        start: { dateTime: task.scheduled_start_time },
        end: { dateTime: task.scheduled_end_time },
        colorId: "9", // Blueberry
      };

      const res = await fetch(
        "https://www.googleapis.com/calendar/v3/calendars/primary/events",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${account.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        }
      );

      if (res.ok) exported++;
    }

    return NextResponse.json({ message: `${exported} tasks exported to Google Calendar.`, exported });
  } catch (err) {
    console.error("[PUT /api/google-sync]", err);
    return NextResponse.json({ error: "Export to Google Calendar failed." }, { status: 500 });
  }
}
