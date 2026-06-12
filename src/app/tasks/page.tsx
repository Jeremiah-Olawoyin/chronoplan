import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { query } from "@/lib/db";
import { TasksClient } from "@/components/tasks-client";

export default async function TasksPage() {
  const session = await getServerSession(authOptions);
  const userId = (session!.user as { id: string }).id;

  const tasks = await query(
    `SELECT * FROM tasks WHERE user_id = $1
     ORDER BY
       CASE priority WHEN 'CRITICAL' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'MEDIUM' THEN 3 WHEN 'LOW' THEN 4 END ASC,
       deadline ASC`,
    [userId]
  );

  return (
    <TasksClient
      initialTasks={JSON.parse(JSON.stringify(tasks))}
      userName={session!.user?.name ?? undefined}
    />
  );
}
