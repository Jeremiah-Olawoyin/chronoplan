import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { query } from "@/lib/db";
import { DashboardClient } from "@/components/dashboard-client";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const userId = (session!.user as { id: string }).id;

  // Server-side data fetch
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const [events, tasks] = await Promise.all([
    query(
      `SELECT * FROM fixed_events
       WHERE user_id = $1 AND start_time < $3 AND end_time > $2
       ORDER BY start_time ASC`,
      [userId, weekStart.toISOString(), weekEnd.toISOString()]
    ),
    query(
      `SELECT * FROM tasks WHERE user_id = $1
       ORDER BY
         CASE priority WHEN 'CRITICAL' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'MEDIUM' THEN 3 WHEN 'LOW' THEN 4 END ASC,
         deadline ASC`,
      [userId]
    ),
  ]);

  return (
    <DashboardClient
      initialEvents={JSON.parse(JSON.stringify(events))}
      initialTasks={JSON.parse(JSON.stringify(tasks))}
      userName={session!.user?.name ?? "there"}
    />
  );
}
