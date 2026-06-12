"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { MaterialIcon } from "@/components/material-icon";
import { cn } from "@/lib/utils";

export type AppPage = "dashboard" | "tasks" | "settings";

interface AppShellProps {
  activePage: AppPage;
  userName?: string | null;
  children: React.ReactNode;
  onAddTask?: () => void;
  onSync?: () => void;
  syncing?: boolean;
  topBar?: React.ReactNode;
}

const NAV: { page: AppPage; href: string; icon: string; label: string }[] = [
  { page: "dashboard", href: "/dashboard", icon: "calendar_today", label: "Planner" },
  { page: "tasks", href: "/tasks", icon: "inventory_2", label: "Task List" },
  { page: "settings", href: "/settings", icon: "settings", label: "Settings" },
];

export function AppShell({
  activePage,
  userName,
  children,
  onAddTask,
  onSync,
  syncing,
  topBar,
}: AppShellProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-background text-on-background">
      <aside className="fixed left-0 top-0 bottom-0 z-40 hidden md:flex flex-col p-glass-padding bg-surface-container-low/20 backdrop-blur-xl border-r border-white/10 w-72 rounded-r-xl shadow-[40px_0_80px_-15px_rgba(0,0,0,0.5)]">
        <div className="mb-12 px-2 pt-4">
          <Link href="/dashboard" className="font-headline-xl text-primary tracking-tighter block">
            ChronoPlan
          </Link>
          <p className="font-body-md text-on-surface-variant opacity-70 mt-1">
            {userName ? `Hello, ${userName.split(" ")[0]}` : "Active Account"}
          </p>
        </div>
        <nav className="flex-1 space-y-2">
          {NAV.map(({ page, href, icon, label }) => {
            const isActive = activePage === page;
            return (
              <Link
                key={page}
                href={href}
                className={cn(
                  "flex items-center gap-4 w-full px-6 py-4 rounded-full transition-all",
                  isActive
                    ? "bg-tertiary-container text-on-tertiary-container shadow-lg shadow-tertiary/20 translate-x-1"
                    : "text-on-surface-variant opacity-70 hover:bg-white/10 hover:opacity-100"
                )}
              >
                <MaterialIcon name={icon} />
                <span className="font-body-md">{label}</span>
              </Link>
            );
          })}
          {onAddTask && (
            <button
              type="button"
              onClick={onAddTask}
              className="flex items-center gap-4 w-full px-6 py-4 text-on-surface-variant opacity-70 hover:bg-white/10 hover:opacity-100 transition-all rounded-full"
            >
              <MaterialIcon name="upload_file" />
              <span className="font-body-md">Upload Task Details</span>
            </button>
          )}
        </nav>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/" })}
          className="flex items-center gap-4 w-full px-6 py-4 text-on-surface-variant opacity-70 hover:bg-white/10 hover:opacity-100 transition-all rounded-full mb-4"
        >
          <MaterialIcon name="logout" />
          <span className="font-body-md">Sign Out</span>
        </button>
      </aside>

      {topBar ?? (
        <header className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-6 md:px-container-padding py-4 max-w-7xl mx-auto bg-surface/10 backdrop-blur-3xl rounded-full mt-4 mx-4 border border-white/20 shadow-2xl shadow-black/40 md:left-72">
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="font-display-lg text-headline-lg-mobile tracking-tighter text-primary md:hidden"
            >
              CP
            </Link>
            <span className="hidden md:block font-display-lg text-headline-lg-mobile tracking-tighter text-primary">
              {activePage === "dashboard" && "Planner"}
              {activePage === "tasks" && "Tasks"}
              {activePage === "settings" && "Settings"}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {onSync && (
              <button
                type="button"
                onClick={onSync}
                disabled={syncing}
                title="Arrange Schedule"
                className={cn(
                  "material-symbols-outlined text-primary p-2 rounded-full hover:bg-white/5 transition-colors scale-95 active:scale-90",
                  syncing && "sync-spin"
                )}
              >
                sync
              </button>
            )}
            <Link
              href="/settings"
              className={cn(
                "material-symbols-outlined text-primary p-2 rounded-full hover:bg-white/5 transition-colors",
                pathname === "/settings" && "bg-white/10"
              )}
            >
              account_circle
            </Link>
          </div>
        </header>
      )}

      <div className="md:pl-72">{children}</div>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface-container-low/80 backdrop-blur-3xl px-8 py-4 flex justify-between items-center border-t border-white/10">
        {NAV.map(({ page, href, icon, label }) => (
          <Link
            key={page}
            href={href}
            className={cn(
              "flex flex-col items-center gap-1 transition-transform active:scale-90",
              activePage === page ? "text-primary" : "text-on-surface-variant"
            )}
          >
            <MaterialIcon name={icon} filled={activePage === page} className="text-xl" />
            <span className="text-[10px] uppercase font-bold tracking-tighter">
              {label.split(" ")[0]}
            </span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
