"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Calendar,
  LayoutDashboard,
  ListTodo,
  Settings,
  LogOut,
  ChevronRight,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarProps {
  user: { name?: string | null; email?: string | null };
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tasks",     label: "Task Backlog", icon: ListTodo },
  { href: "/settings",  label: "Settings",     icon: Settings },
];

function NavContent({ setMobileOpen, user }: { setMobileOpen: (open: boolean) => void; user: { name?: string | null; email?: string | null } }) {
  const pathname = usePathname();

  return (
    <>
      {/* Logo */}
      <div className="flex items-center justify-between px-4 h-14 border-b border-[#27272A] flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-[#6366F1] flex items-center justify-center flex-shrink-0">
            <Calendar className="w-4 h-4 text-white" />
          </div>
          <span className="text-[#FAFAFA] font-semibold text-sm tracking-tight">ChronoPlan</span>
        </div>
        {/* Mobile close button */}
        <button
          onClick={() => setMobileOpen(false)}
          className="md:hidden text-[#52525B] hover:text-[#A1A1AA] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors group",
                isActive
                  ? "bg-[#27272A] text-[#FAFAFA]"
                  : "text-[#A1A1AA] hover:bg-[#27272A]/60 hover:text-[#FAFAFA]"
              )}
            >
              <Icon className={cn("w-4 h-4 flex-shrink-0", isActive ? "text-[#6366F1]" : "text-[#52525B] group-hover:text-[#A1A1AA]")} />
              {label}
              {isActive && <ChevronRight className="w-3 h-3 ml-auto text-[#6366F1]" />}
            </Link>
          );
        })}
      </nav>

      {/* User + sign out */}
      <div className="p-2 border-t border-[#27272A]">
        <div className="px-3 py-2 mb-1">
          <p className="text-[#FAFAFA] text-sm font-medium truncate">{user.name ?? "User"}</p>
          <p className="text-[#52525B] text-xs truncate">{user.email}</p>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[#A1A1AA] hover:bg-[#27272A]/60 hover:text-[#EF4444] text-sm transition-colors"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          Sign out
        </button>
      </div>
    </>
  );
}

export function Sidebar({ user }: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-56 flex-shrink-0 bg-[#18181B] border-r border-[#27272A] flex-col h-full">
        <NavContent setMobileOpen={setMobileOpen} user={user} />
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-4 h-14 bg-[#18181B] border-b border-[#27272A]">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-[#6366F1] flex items-center justify-center">
            <Calendar className="w-4 h-4 text-white" />
          </div>
          <span className="text-[#FAFAFA] font-semibold text-sm tracking-tight">ChronoPlan</span>
        </div>
        <button
          onClick={() => setMobileOpen(true)}
          className="text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0"
            style={{ backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(2px)" }}
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-56 flex-shrink-0 bg-[#18181B] border-r border-[#27272A] flex flex-col h-full animate-slide-in">
            <NavContent setMobileOpen={setMobileOpen} user={user} />
          </aside>
        </div>
      )}

      <div className="md:hidden h-14 flex-shrink-0" />
    </>
  );
}
