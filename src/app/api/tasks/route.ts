import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { query } from "@/lib/db";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

const CreateTaskSchema = z.object({
  title: z.string().min(1, "Title is required").max(255),
  description: z.string().max(1000).optional(),
  duration: z
    .number()
    .int()
    .positive("Duration must be a positive integer (minutes)"),
  deadline: z.string().datetime({ message: "Deadline must be an ISO datetime string" }),
  priority: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]).default("MEDIUM"),
});

// GET /api/tasks — fetch user's tasks
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = (session.user as { id: string }).id;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status"); // optional filter

  try {
    let sql: string;
    let params: unknown[];

    if (status) {
      sql = `SELECT * FROM tasks WHERE user_id = $1 AND status = $2 ORDER BY
               CASE priority WHEN 'CRITICAL' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'MEDIUM' THEN 3 WHEN 'LOW' THEN 4 END ASC,
               deadline ASC`;
      params = [userId, status.toUpperCase()];
    } else {
      sql = `SELECT * FROM tasks WHERE user_id = $1 ORDER BY
               CASE priority WHEN 'CRITICAL' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'MEDIUM' THEN 3 WHEN 'LOW' THEN 4 END ASC,
               deadline ASC`;
      params = [userId];
    }

    const tasks = await query(sql, params);
    return NextResponse.json({ tasks });
  } catch (err) {
    console.error("[GET /api/tasks]", err);
    return NextResponse.json({ error: "Failed to fetch tasks." }, { status: 500 });
  }
}

// POST /api/tasks — create a new task
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = (session.user as { id: string }).id;

  try {
    const body = await req.json();
    const parsed = CreateTaskSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { title, description, duration, deadline, priority } = parsed.data;

    const [task] = await query(
      `INSERT INTO tasks (user_id, title, description, duration, deadline, priority, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'UNSCHEDULED')
       RETURNING *`,
      [userId, title.trim(), description?.trim() ?? null, duration, deadline, priority]
    );

    return NextResponse.json({ task }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/tasks]", err);
    return NextResponse.json({ error: "Failed to create task." }, { status: 500 });
  }
}
