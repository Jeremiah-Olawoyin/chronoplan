import { Task } from "@/types";

export const PRIORITY_BADGE: Record<
  Task["priority"],
  { label: string; className: string }
> = {
  CRITICAL: {
    label: "URGENT",
    className: "bg-error-container text-on-error-container",
  },
  HIGH: {
    label: "MUST DO",
    className: "bg-tertiary-fixed-dim text-on-tertiary-fixed",
  },
  MEDIUM: {
    label: "TASK",
    className: "bg-white/10 text-primary border border-white/10",
  },
  LOW: {
    label: "LATER",
    className: "bg-white/10 text-primary",
  },
};

export function statusLabel(status: Task["status"]): string {
  switch (status) {
    case "COMPLETED":
      return "Done";
    case "SCHEDULED":
      return "Scheduled";
    case "UNSCHEDULED":
      return "Waiting";
    default:
      return status;
  }
}
