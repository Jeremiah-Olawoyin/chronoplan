import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { query, queryOne } from "@/lib/db";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

const UpdateEventSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().max(1000).optional().nullable(),
  start_time: z.string().datetime().optional(),
  end_time: z.string().datetime().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id: string }).id;
  const { id } = await params;

  const existing = await queryOne(
    "SELECT id FROM fixed_events WHERE id = $1 AND user_id = $2",
    [id, userId]
  );
  if (!existing) return NextResponse.json({ error: "Event not found." }, { status: 404 });

  const body = await req.json();
  const parsed = UpdateEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 });
  }

  const updates = parsed.data;
  const fields: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (updates.title !== undefined)       { fields.push(`title = $${idx++}`);       values.push(updates.title); }
  if (updates.description !== undefined) { fields.push(`description = $${idx++}`); values.push(updates.description); }
  if (updates.start_time !== undefined)  { fields.push(`start_time = $${idx++}`);  values.push(updates.start_time); }
  if (updates.end_time !== undefined)    { fields.push(`end_time = $${idx++}`);    values.push(updates.end_time); }

  if (fields.length === 0) return NextResponse.json({ error: "No fields to update." }, { status: 400 });

  values.push(id, userId);
  const [event] = await query(
    `UPDATE fixed_events SET ${fields.join(", ")} WHERE id = $${idx++} AND user_id = $${idx} RETURNING *`,
    values
  );

  return NextResponse.json({ event });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id: string }).id;
  const { id } = await params;

  const result = await query(
    "DELETE FROM fixed_events WHERE id = $1 AND user_id = $2 RETURNING id",
    [id, userId]
  );

  if (result.length === 0) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  return NextResponse.json({ message: "Event deleted." });
}
