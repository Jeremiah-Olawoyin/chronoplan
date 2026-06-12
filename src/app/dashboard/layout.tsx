import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { initializeDatabase } from "@/lib/init-db";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await initializeDatabase();
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/");
  }
  return <>{children}</>;
}
