import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { query, withTransaction } from "@/lib/db";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

// GET /api/notifications — fetch due notifications, auto-generate for upcoming tasks
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id: string }).id;

  try {
    // Generate notifications in background - don't block main response
    try {
      await generateUpcomingNotifications(userId);
    } catch (genErr) {
      console.error("[generateNotifications error]", genErr);
      // Continue even if notification generation fails
    };

    const notifications = await query(
      `SELECT * FROM notifications
       WHERE user_id = $1
         AND status = 'PENDING'
         AND trigger_time <= NOW() + INTERVAL '15 minutes'
       ORDER BY trigger_time ASC
       LIMIT 20`,
      [userId]
    );

    return NextResponse.json({ notifications });
  } catch (err) {
    console.error("[GET /api/notifications]", err);
    return NextResponse.json({ error: "Failed to fetch notifications." }, { status: 500 });
  }
}

async function generateUpcomingNotifications(userId: string): Promise<void> {
  const upcomingTasks = await query<{
    id: string;
    title: string;
    scheduled_start_time: string;
  }>(
    `SELECT t.id, t.title, t.scheduled_start_time
     FROM tasks t
     WHERE t.user_id = $1
       AND t.status = 'SCHEDULED'
       AND t.scheduled_start_time BETWEEN NOW() AND NOW() + INTERVAL '30 minutes'
       AND NOT EXISTS (
         SELECT 1 FROM notifications n
         WHERE n.user_id = $1
           AND n.message LIKE '%' || t.title || '%'
           AND n.status != 'FAILED'
       )`,
    [userId]
  );

  if (upcomingTasks.length === 0) return;

  await withTransaction(async (client) => {
    for (const task of upcomingTasks) {
      await client.query(
        `INSERT INTO notifications (user_id, title, message, trigger_time)
         VALUES ($1, 'Task Starting Soon', $2, $3)`,
        [userId, `"${task.title}" is scheduled to start soon.`, task.scheduled_start_time]
      );
    }
  });
}
