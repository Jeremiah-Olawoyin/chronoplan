"use client";

import { useMemo, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PRIORITY_STYLES, formatTime } from "@/lib/utils";
import { Task, FixedEvent } from "@/types";
import { addDays, startOfWeek, format, isSameDay } from "date-fns";

interface CalendarGridProps {
  events: FixedEvent[];
  tasks: Task[];
  viewMode: "week" | "day";
  selectedDate: Date;
  onDateChange: (date: Date) => void;
  onEventClick: (event: FixedEvent) => void;
  onTaskClick: (task: Task) => void;
}

const HOUR_HEIGHT = 56;
const START_HOUR = 6;
const END_HOUR = 23;
const HOURS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);

function timeToPixels(date: Date): number {
  const hours = date.getHours() + date.getMinutes() / 60;
  return (hours - START_HOUR) * HOUR_HEIGHT;
}

function durationToPixels(minutes: number): number {
  return (minutes / 60) * HOUR_HEIGHT;
}

function formatHour(hour: number): string {
  if (hour === 0) return "12 AM";
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return "12 PM";
  return `${hour - 12} PM`;
}

export function CalendarGrid({ events, tasks, viewMode, selectedDate, onDateChange, onEventClick, onTaskClick }: CalendarGridProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      const now = new Date();
      scrollRef.current.scrollTop = Math.max(0, timeToPixels(now) - 100);
    }
  }, []);

  const weekDays = useMemo(() => {
    if (viewMode === "day") return [selectedDate];
    const start = startOfWeek(selectedDate, { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [selectedDate, viewMode]);

  function navigateDate(direction: "prev" | "next") {
    const delta = viewMode === "week" ? 7 : 1;
    onDateChange(addDays(selectedDate, direction === "next" ? delta : -delta));
  }

  const today = new Date();

  return (
    <div className="flex flex-col h-full bg-[#09090B]">
      {/* Nav */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#27272A] flex-shrink-0">
        <div className="flex items-center gap-2">
          <button onClick={() => onDateChange(new Date())} className="px-2.5 py-1 text-xs text-[#A1A1AA] hover:text-[#FAFAFA] bg-[#27272A] hover:bg-[#3F3F46] rounded-md transition-colors">Today</button>
          <button onClick={() => navigateDate("prev")} className="p-1 text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#27272A] rounded-md transition-colors"><ChevronLeft className="w-4 h-4" /></button>
          <button onClick={() => navigateDate("next")} className="p-1 text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#27272A] rounded-md transition-colors"><ChevronRight className="w-4 h-4" /></button>
          <span className="text-[#FAFAFA] text-sm font-medium">
            {viewMode === "week"
              ? `${format(weekDays[0], "MMM d")} – ${format(weekDays[weekDays.length - 1], "MMM d, yyyy")}`
              : format(selectedDate, "MMMM d, yyyy")}
          </span>
        </div>
      </div>

      {/* Day headers */}
      <div className="flex border-b border-[#27272A] flex-shrink-0" style={{ paddingLeft: "52px" }}>
        {weekDays.map((day) => {
          const isToday = isSameDay(day, today);
          return (
            <div key={day.toISOString()} className="flex-1 flex flex-col items-center py-2 cursor-pointer" onClick={() => onDateChange(day)}>
              <span className={`text-xs font-medium uppercase tracking-wider ${isToday ? "text-[#6366F1]" : "text-[#52525B]"}`}>{format(day, "EEE")}</span>
              <span className={`text-sm font-semibold mt-0.5 w-7 h-7 flex items-center justify-center rounded-full ${isToday ? "bg-[#6366F1] text-white" : "text-[#A1A1AA]"}`}>{format(day, "d")}</span>
            </div>
          );
        })}
      </div>

      {/* Scrollable grid */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto overflow-x-hidden relative">
        <div className="flex" style={{ height: `${HOURS.length * HOUR_HEIGHT}px` }}>
          {/* Time labels */}
          <div className="flex-shrink-0 relative" style={{ width: "52px" }}>
            {HOURS.map((hour) => (
              <div key={hour} className="absolute flex items-start justify-end pr-2" style={{ top: `${(hour - START_HOUR) * HOUR_HEIGHT}px`, height: `${HOUR_HEIGHT}px`, width: "52px" }}>
                <span className="text-[10px] text-[#3F3F46] mt-[-6px] font-medium">{formatHour(hour)}</span>
              </div>
            ))}
          </div>

          {/* Day columns */}
          {weekDays.map((day) => {
            const dayEvents = events.filter((e) => isSameDay(new Date(e.start_time), day));
            const dayTasks = tasks.filter((t) => t.scheduled_start_time && isSameDay(new Date(t.scheduled_start_time), day));
            const isToday = isSameDay(day, today);

            return (
              <div key={day.toISOString()} className="flex-1 relative border-l border-[#27272A]">
                {HOURS.map((hour) => (
                  <div key={hour} className="absolute w-full border-t border-[#27272A]/50" style={{ top: `${(hour - START_HOUR) * HOUR_HEIGHT}px` }} />
                ))}

                {isToday && (
                  <div className="absolute w-full flex items-center z-20 pointer-events-none" style={{ top: `${timeToPixels(today)}px` }}>
                    <div className="w-2 h-2 rounded-full bg-[#6366F1] -ml-1 flex-shrink-0" />
                    <div className="flex-1 h-px bg-[#6366F1]" />
                  </div>
                )}

                {dayEvents.map((event) => {
                  const start = new Date(event.start_time);
                  const end = new Date(event.end_time);
                  const top = timeToPixels(start);
                  const height = Math.max(20, durationToPixels((end.getTime() - start.getTime()) / 60_000));
                  return (
                    <div key={event.id} onClick={() => onEventClick(event)} className="absolute left-1 right-1 rounded-md border-l-2 px-2 py-1 cursor-pointer overflow-hidden task-block z-10" style={{ top: `${top}px`, height: `${height}px`, backgroundColor: "#1E293B", borderLeftColor: "#38BDF8" }}>
                      <p className="text-[11px] font-semibold text-[#38BDF8] leading-tight truncate">{event.title}</p>
                      {height > 28 && <p className="text-[10px] text-[#A1A1AA] truncate">{formatTime(start)} – {formatTime(end)}</p>}
                    </div>
                  );
                })}

                {dayTasks.map((task) => {
                  if (!task.scheduled_start_time || !task.scheduled_end_time) return null;
                  const start = new Date(task.scheduled_start_time);
                  const end = new Date(task.scheduled_end_time);
                  const top = timeToPixels(start);
                  const height = Math.max(20, durationToPixels((end.getTime() - start.getTime()) / 60_000));
                  const styles = PRIORITY_STYLES[task.priority];
                  const borderColor = { CRITICAL: "#EF4444", HIGH: "#F97316", MEDIUM: "#38BDF8", LOW: "#94A3B8" }[task.priority];
                  return (
                    <div key={task.id} onClick={() => onTaskClick(task)} className={`absolute left-1 right-1 rounded-md border-l-2 px-2 py-1 cursor-pointer overflow-hidden task-block z-10 ${styles.bg}`} style={{ top: `${top}px`, height: `${height}px`, borderLeftColor: borderColor }}>
                      <p className={`font-semibold leading-tight truncate ${styles.text}`} style={{ fontSize: "11px" }}>{task.title}</p>
                      {height > 28 && <p className="text-[10px] text-[#A1A1AA] truncate">{formatTime(start)} – {formatTime(end)}</p>}
                      {height > 44 && <span className={`text-[9px] font-medium uppercase ${styles.text} opacity-70`}>{styles.label}</span>}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
