import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { queryOne } from "@/lib/db";
import { SettingsClient } from "@/components/settings-client";

export default async function SettingsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session!.user as { id: string }).id;

  const googleAccount = await queryOne<{ provider: string; expires_at: number | null }>(
    `SELECT provider, expires_at FROM accounts WHERE user_id = $1 AND provider = 'google'`,
    [userId]
  );

  const now = new Date();
  const isGoogleConnected = !!googleAccount;
  const isTokenExpired = googleAccount?.expires_at
    ? googleAccount.expires_at * 1000 < now.getTime()
    : false;

  return (
    <SettingsClient
      user={{
        name: session!.user?.name ?? "",
        email: session!.user?.email ?? "",
      }}
      googleConnected={isGoogleConnected}
      googleTokenExpired={isTokenExpired}
    />
  );
}
