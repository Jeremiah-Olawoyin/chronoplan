import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { query } from "@/lib/db";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

const CreateEventSchema = z.object({
  title: z.string().min(1, "Title is required").max(255),
  description: z.string().max(1000).optional(),
  start_time: z.string().datetime({ message: "start_time must be ISO datetime" }),
  end_time: z.string().datetime({ message: "end_time must be ISO datetime" }),
}).refine((d) => new Date(d.end_time) > new Date(d.start_time), {
  message: "end_time must be after start_time",
  path: ["end_time"],
});

// GET /api/events — list user's fixed events
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id: string }).id;

  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  try {
    let sql: string;
    let params: unknown[];

    if (from && to) {
      // Fetch events overlapping the given window
      sql = `SELECT * FROM fixed_events
             WHERE user_id = $1
               AND start_time < $3
               AND end_time > $2
             ORDER BY start_time ASC`;
      params = [userId, from, to];
    } else {
      sql = `SELECT * FROM fixed_events WHERE user_id = $1 ORDER BY start_time ASC`;
      params = [userId];
    }

    const events = await query(sql, params);
    return NextResponse.json({ events });
  } catch (err) {
    console.error("[GET /api/events]", err);
    return NextResponse.json({ error: "Failed to fetch events." }, { status: 500 });
  }
}

// POST /api/events — create a fixed event
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id: string }).id;

  try {
    const body = await req.json();
    const parsed = CreateEventSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { title, description, start_time, end_time } = parsed.data;

    const [event] = await query(
      `INSERT INTO fixed_events (user_id, title, description, start_time, end_time)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, title.trim(), description?.trim() ?? null, start_time, end_time]
    );

    return NextResponse.json({ event }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/events]", err);
    return NextResponse.json({ error: "Failed to create event." }, { status: 500 });
  }
}
