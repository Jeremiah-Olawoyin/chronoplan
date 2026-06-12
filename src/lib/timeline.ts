import { FixedEvent, Task } from "@/types";

export type TimelineEntry =
  | { kind: "event"; data: FixedEvent; start: Date; end: Date }
  | { kind: "task"; data: Task; start: Date; end: Date };

export function buildTimeline(events: FixedEvent[], tasks: Task[]): TimelineEntry[] {
  const entries: TimelineEntry[] = [];

  for (const e of events) {
    entries.push({
      kind: "event",
      data: e,
      start: new Date(e.start_time),
      end: new Date(e.end_time),
    });
  }

  for (const t of tasks) {
    if (t.status === "SCHEDULED" && t.scheduled_start_time && t.scheduled_end_time) {
      entries.push({
        kind: "task",
        data: t,
        start: new Date(t.scheduled_start_time),
        end: new Date(t.scheduled_end_time),
      });
    }
  }

  return entries.sort((a, b) => a.start.getTime() - b.start.getTime());
}

export function formatTimeRange(start: Date, end: Date): string {
  const opts: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit", hour12: true };
  return `${start.toLocaleTimeString("en-US", opts)} — ${end.toLocaleTimeString("en-US", opts)}`;
}
