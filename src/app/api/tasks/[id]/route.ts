import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { query, queryOne } from "@/lib/db";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

const UpdateTaskSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().max(1000).optional().nullable(),
  duration: z.number().int().positive().optional(),
  deadline: z.string().datetime().optional(),
  priority: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]).optional(),
  status: z.enum(["UNSCHEDULED", "SCHEDULED", "COMPLETED"]).optional(),
});

// GET /api/tasks/[id]
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id: string }).id;
  const { id } = await params;

  const task = await queryOne(
    "SELECT * FROM tasks WHERE id = $1 AND user_id = $2",
    [id, userId]
  );

  if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 });
  return NextResponse.json({ task });
}

// PATCH /api/tasks/[id]
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id: string }).id;
  const { id } = await params;

  const existing = await queryOne(
    "SELECT id FROM tasks WHERE id = $1 AND user_id = $2",
    [id, userId]
  );
  if (!existing) return NextResponse.json({ error: "Task not found." }, { status: 404 });

  const body = await req.json();
  const parsed = UpdateTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updates = parsed.data;
  const fields: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (updates.title !== undefined)       { fields.push(`title = $${idx++}`);       values.push(updates.title); }
  if (updates.description !== undefined) { fields.push(`description = $${idx++}`); values.push(updates.description); }
  if (updates.duration !== undefined)    { fields.push(`duration = $${idx++}`);    values.push(updates.duration); }
  if (updates.deadline !== undefined)    { fields.push(`deadline = $${idx++}`);    values.push(updates.deadline); }
  if (updates.priority !== undefined)    { fields.push(`priority = $${idx++}`);    values.push(updates.priority); }
  if (updates.status !== undefined) {
    fields.push(`status = $${idx++}`);
    values.push(updates.status);
    // Clear schedule times if reverting to unscheduled
    if (updates.status === "UNSCHEDULED") {
      fields.push(`scheduled_start_time = NULL`);
      fields.push(`scheduled_end_time = NULL`);
    }
  }

  if (fields.length === 0) {
    return NextResponse.json({ error: "No fields to update." }, { status: 400 });
  }

  values.push(id, userId);
  const [task] = await query(
    `UPDATE tasks SET ${fields.join(", ")} WHERE id = $${idx++} AND user_id = $${idx} RETURNING *`,
    values
  );

  return NextResponse.json({ task });
}

// DELETE /api/tasks/[id]
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id: string }).id;
  const { id } = await params;

  const result = await query(
    "DELETE FROM tasks WHERE id = $1 AND user_id = $2 RETURNING id",
    [id, userId]
  );

  if (result.length === 0) return NextResponse.json({ error: "Task not found." }, { status: 404 });
  return NextResponse.json({ message: "Task deleted." });
}
