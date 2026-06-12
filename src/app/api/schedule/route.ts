import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { withTransaction } from "@/lib/db";
import { runSchedulingEngine } from "@/lib/algorithm";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { addDays, startOfDay } from "date-fns";

const ScheduleRequestSchema = z.object({
  windowDays: z.number().int().min(1).max(30).default(7),
  fromDate: z.string().datetime({ local: true }).optional(),
});

// POST /api/schedule — trigger the deterministic scheduling engine
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = (session.user as { id: string }).id;

  try {
    const body = await req.json().catch(() => ({}));
    const parsed = ScheduleRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { windowDays, fromDate } = parsed.data;

    const windowStart = fromDate ? new Date(fromDate) : startOfDay(new Date());
    const windowEnd = addDays(windowStart, windowDays);

    const startTime = Date.now();

    const result = await withTransaction(async (client) => {
      return runSchedulingEngine(client, userId, windowStart, windowEnd);
    });

    const executionMs = Date.now() - startTime;

    return NextResponse.json({
      success: true,
      executionMs,
      windowStart: windowStart.toISOString(),
      windowEnd: windowEnd.toISOString(),
      ...result,
      alerts:
        result.unschedulable.length > 0
          ? [
              `${result.unschedulable.length} task${result.unschedulable.length > 1 ? "s" : ""} could not be scheduled before their deadline. Consider adjusting fixed events or deadlines.`,
            ]
          : [],
    });
  } catch (err) {
    console.error("[POST /api/schedule]", err);
    return NextResponse.json(
      { error: "Scheduling engine failed. Please try again." },
      { status: 500 }
    );
  }
}

// DELETE /api/schedule — unschedule all tasks (reset to UNSCHEDULED)
export async function DELETE() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = (session.user as { id: string }).id;

  try {
    await withTransaction(async (client) => {
      await client.query(
        `UPDATE tasks
         SET status = 'UNSCHEDULED',
             scheduled_start_time = NULL,
             scheduled_end_time = NULL
         WHERE user_id = $1 AND status = 'SCHEDULED'`,
        [userId]
      );
    });

    return NextResponse.json({ message: "All scheduled tasks reset to UNSCHEDULED." });
  } catch (err) {
    console.error("[DELETE /api/schedule]", err);
    return NextResponse.json({ error: "Failed to reset schedule." }, { status: 500 });
  }
}
