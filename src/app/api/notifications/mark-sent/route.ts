import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { query } from "@/lib/db";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id: string }).id;

  const { ids } = await req.json();
  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: "ids array required." }, { status: 400 });
  }

  const placeholders = ids.map((_, i) => `$${i + 2}`).join(", ");
  await query(
    `UPDATE notifications SET status = 'SENT'
     WHERE user_id = $1 AND id IN (${placeholders})`,
    [userId, ...ids]
  );

  return NextResponse.json({ message: "Notifications marked sent." });
}
