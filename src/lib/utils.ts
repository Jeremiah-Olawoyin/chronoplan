import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const PRIORITY_STYLES: Record<
  string,
  { bg: string; border: string; text: string; label: string; dot: string }
> = {
  CRITICAL: {
    bg: "bg-[#451A1A]",
    border: "border-[#EF4444]",
    text: "text-[#EF4444]",
    label: "Critical",
    dot: "bg-[#EF4444]",
  },
  HIGH: {
    bg: "bg-[#432115]",
    border: "border-[#F97316]",
    text: "text-[#F97316]",
    label: "High",
    dot: "bg-[#F97316]",
  },
  MEDIUM: {
    bg: "bg-[#162E3D]",
    border: "border-[#38BDF8]",
    text: "text-[#38BDF8]",
    label: "Medium",
    dot: "bg-[#38BDF8]",
  },
  LOW: {
    bg: "bg-[#202023]",
    border: "border-[#94A3B8]",
    text: "text-[#94A3B8]",
    label: "Low",
    dot: "bg-[#94A3B8]",
  },
  FIXED: {
    bg: "bg-[#1E293B]",
    border: "border-[#38BDF8]",
    text: "text-[#38BDF8]",
    label: "Fixed",
    dot: "bg-[#38BDF8]",
  },
};

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatDeadline(date: Date | string): string {
  const d = new Date(date);
  const now = new Date();
  const diffMs = d.getTime() - now.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMs < 0) return "Overdue";
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays < 7) return `${diffDays}d`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatTime(date: Date | string): string {
  return new Date(date).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}
