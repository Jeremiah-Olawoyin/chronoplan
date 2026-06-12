"use client";

import { useState, useCallback, useEffect } from "react";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { TaskModal } from "@/components/task-modal";
import { EventModal } from "@/components/event-modal";
import { MaterialIcon } from "@/components/material-icon";
import { Task, FixedEvent } from "@/types";
import { useNotificationPolling } from "@/lib/use-notification-polling";
import { buildTimeline, formatTimeRange, type TimelineEntry } from "@/lib/timeline";
import { PRIORITY_BADGE } from "@/lib/design-priority";
import { formatDuration } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface ScheduleResult {
  scheduled: Array<{ taskId: string; title: string }>;
  unschedulable: Array<{ taskId: string; title: string; reason: string }>;
  alerts: string[];
  executionMs: number;
}

interface DashboardClientProps {
  initialEvents: FixedEvent[];
  initialTasks: Task[];
  userName: string;
}

export function DashboardClient({
  initialEvents,
  initialTasks,
  userName,
}: DashboardClientProps) {
  useNotificationPolling(60_000);

  const [events, setEvents] = useState<FixedEvent[]>(initialEvents);
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [scheduling, setScheduling] = useState(false);
  const [scheduleResult, setScheduleResult] = useState<ScheduleResult | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingEvent, setEditingEvent] = useState<FixedEvent | null>(null);
  const [branchActive, setBranchActive] = useState(false);
  const [auditActive, setAuditActive] = useState(false);
  const [trayOpen, setTrayOpen] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);

  const refreshData = useCallback(async () => {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const [eventsRes, tasksRes] = await Promise.all([
      fetch(`/api/events?from=${weekStart.toISOString()}&to=${weekEnd.toISOString()}`),
      fetch("/api/tasks"),
    ]);

    if (eventsRes.ok) {
      const { events: e } = await eventsRes.json();
      setEvents(e);
    }
    if (tasksRes.ok) {
      const { tasks: t } = await tasksRes.json();
      setTasks(t);
    }
  }, []);

  async function handleOptimize() {
    setScheduling(true);
    setScheduleResult(null);
    try {
      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ windowDays: 7 }),
      });
      const data = await res.json();
      if (res.ok) {
        setScheduleResult(data);
        await refreshData();
        setToastVisible(true);
        setTimeout(() => setToastVisible(false), 5000);
      } else {
        setScheduleResult({
          scheduled: [],
          unschedulable: [],
          alerts: [data.error ?? "Scheduling failed."],
          executionMs: 0,
        });
      }
    } catch {
      setScheduleResult({
        scheduled: [],
        unschedulable: [],
        alerts: ["Network error."],
        executionMs: 0,
      });
    } finally {
      setScheduling(false);
    }
  }

  const unscheduled = tasks.filter((t) => t.status === "UNSCHEDULED");
  const completed = tasks.filter((t) => t.status === "COMPLETED");
  const timeline = buildTimeline(events, tasks);
  const progressPct =
    tasks.length > 0 ? Math.round((completed.length / tasks.length) * 100) : 0;

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry, index) => {
          if (entry.isIntersecting) {
            setTimeout(() => entry.target.classList.add("visible"), index * 100);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    document.querySelectorAll(".reveal-on-scroll").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [timeline.length]);

  useEffect(() => {
    const el = document.getElementById("app-canvas");
    el?.classList.toggle("branch-active", branchActive);
  }, [branchActive]);

  function openEntry(entry: TimelineEntry) {
    if (entry.kind === "event") {
      setEditingEvent(entry.data);
      setEventModalOpen(true);
    } else {
      setEditingTask(entry.data);
      setTaskModalOpen(true);
    }
  }

  const topBar = (
    <header className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-6 md:px-container-padding py-4 max-w-7xl mx-auto bg-surface/10 backdrop-blur-3xl rounded-full mt-4 mx-4 shadow-2xl shadow-black/40 border border-white/20 md:left-72">
      <div className="flex items-center gap-4 md:gap-8 flex-wrap">
        <span className="font-display-lg text-headline-lg-mobile tracking-tighter text-primary md:hidden">CP</span>
        <span className="hidden md:block text-primary font-bold">Today</span>
        <button
          type="button"
          onClick={() => setBranchActive((b) => !b)}
          className={cn(
            "flex items-center gap-2 text-on-surface-variant hover:text-primary transition-colors px-4 py-1 rounded-full border border-white/10 hover:border-white/20 bg-white/5 text-xs uppercase tracking-widest",
            branchActive && "bg-primary/10 text-primary border-primary/20"
          )}
        >
          <MaterialIcon name="terminal" className="text-sm" />
          Branch Workspace
        </button>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setEventModalOpen(true);
          }}
          className="material-symbols-outlined text-primary p-2 rounded-full hover:bg-white/5 hidden sm:inline"
          title="Add Event"
        >
          event
        </button>
        <button
          type="button"
          onClick={handleOptimize}
          disabled={scheduling || unscheduled.length === 0}
          className={cn(
            "material-symbols-outlined text-primary p-2 rounded-full hover:bg-white/5 transition-colors scale-95 active:scale-90 disabled:opacity-40",
            scheduling && "sync-spin"
          )}
          title="Arrange Schedule"
        >
          sync
        </button>
        <Link href="/settings" className="material-symbols-outlined text-primary p-2 rounded-full hover:bg-white/5">
          account_circle
        </Link>
      </div>
    </header>
  );

  return (
    <AppShell
      activePage="dashboard"
      userName={userName}
      onAddTask={() => {
        setEditingTask(null);
        setTaskModalOpen(true);
      }}
      topBar={topBar}
    >
      <div
        className={cn(
          "fixed top-24 left-1/2 -translate-x-1/2 z-[100] bg-surface-container-highest/90 backdrop-blur-2xl border border-white/20 px-8 py-4 rounded-full shadow-2xl flex items-center gap-6 transition-all duration-500 pointer-events-none",
          toastVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-full"
        )}
      >
        <div className="flex items-center gap-2">
          <MaterialIcon name="auto_awesome" className="text-tertiary-fixed-dim" />
          <span className="font-label-sm text-primary uppercase tracking-widest">Arranged</span>
        </div>
        <div className="w-px h-6 bg-white/10" />
        <div className="flex gap-4">
          <div className="flex flex-col">
            <span className="text-[10px] text-on-surface-variant uppercase">Scheduled</span>
            <span className="font-bold text-primary">{scheduleResult?.scheduled.length ?? 0} Tasks</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-on-surface-variant uppercase">Postponed</span>
            <span className="font-bold text-on-surface-variant">{scheduleResult?.unschedulable.length ?? 0} Tasks</span>
          </div>
        </div>
      </div>

      <main className="pt-32 md:pl-0 pr-4 min-h-screen relative pb-40" id="app-canvas">
        <div className="max-w-6xl mx-auto px-6 md:px-container-padding pb-section-margin transition-all duration-500" id="main-content-wrapper">
          <div className="production-view">
            <section className="focus-orbit-section mb-section-margin grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="font-display-lg text-primary mb-4 leading-tight">
                  Your Daily
                  <br />
                  Progress
                </h2>
                <p className="font-body-lg text-on-surface-variant max-w-md">
                  Your daily schedule shows when you work best based on your tasks and calendar events.
                </p>
                <div className="mt-8 flex gap-4">
                  <div className="flex flex-col">
                    <span className="font-label-sm text-tertiary-fixed-dim">CURRENT PROGRESS</span>
                    <span className="font-headline-lg text-primary">{progressPct}%</span>
                  </div>
                  <div className="w-px h-12 bg-white/10 mx-4" />
                  <div className="flex flex-col">
                    <span className="font-label-sm text-on-surface-variant">PENDING TASKS</span>
                    <span className="font-headline-lg text-on-surface-variant">{unscheduled.length}</span>
                  </div>
                </div>
              </div>
              <div className="relative flex justify-center items-center h-[300px] md:h-[400px]">
                <div className="absolute inset-0 bg-radial-[circle_at_center] from-tertiary-fixed-dim/5 to-transparent blur-3xl" />
                <div className="w-64 h-64 border border-white/5 rounded-full flex justify-center items-center">
                  <div className="w-48 h-48 border border-white/10 rounded-full flex justify-center items-center relative">
                    <div className="w-32 h-32 border border-tertiary-fixed-dim/20 rounded-full flex justify-center items-center orbit-pulse">
                      <div className="w-16 h-16 bg-tertiary-fixed-dim rounded-full core-pulse" />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section
              className={cn("space-y-stack-gap relative", auditActive && "audit-active")}
              id="timeline-container"
            >
              <div className="absolute inset-0 energy-wave pointer-events-none z-0" />
              <div className="absolute left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-white/10 to-transparent -translate-x-1/2 hidden md:block z-0" />

              {timeline.length === 0 ? (
                <div className="text-center py-24 neo-glass rounded-xl p-12">
                  <p className="font-body-lg text-on-surface-variant mb-6">No scheduled items yet.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTask(null);
                      setTaskModalOpen(true);
                    }}
                    className="px-8 py-3 bg-tertiary-fixed-dim text-on-tertiary-fixed rounded-full font-bold"
                  >
                    Add a Task
                  </button>
                </div>
              ) : (
                timeline.map((entry, index) => (
                  <TimelineRow key={`${entry.kind}-${entry.kind === "event" ? entry.data.id : entry.data.id}`} entry={entry} index={index} onOpen={() => openEntry(entry)} />
                ))
              )}
            </section>
          </div>

          <div className="branch-view hidden border-l border-white/10 pl-8 mt-12">
            <div className="flex items-center gap-4 mb-8">
              <MaterialIcon name="science" className="text-tertiary-fixed-dim" />
              <h2 className="font-headline-lg text-primary">Sandbox Branch</h2>
              <span className="ml-auto font-label-sm bg-white/5 px-4 py-1 rounded-full text-on-surface-variant/60 uppercase">Simulation Mode</span>
            </div>
            <p className="text-on-surface-variant font-body-md opacity-60">
              Branch workspace preview — adjust tasks on the main timeline to compare scenarios.
            </p>
          </div>
        </div>

        <div className="fixed bottom-0 left-0 right-0 z-[80] md:left-72 bg-surface-container-low/80 backdrop-blur-2xl border-t border-white/10 px-6 md:px-container-padding py-3 flex items-center gap-6">
          <div className="flex items-center gap-2 shrink-0">
            <MaterialIcon name="history" className="text-sm text-on-surface-variant" />
            <span className="font-label-sm text-on-surface-variant uppercase tracking-widest hidden sm:inline">
              Accountability Audit
            </span>
          </div>
          <input
            className="flex-1"
            type="range"
            min={0}
            max={100}
            value={auditActive ? 50 : 0}
            onChange={(e) => setAuditActive(Number(e.target.value) > 5)}
          />
          <div className={cn("w-24 font-label-sm uppercase text-right", auditActive ? "text-primary" : "text-on-surface-variant/40")}>
            {auditActive ? "Viewing History" : "Inactive"}
          </div>
        </div>
      </main>

      <div
        className={cn(
          "fixed bottom-24 right-4 md:right-8 z-[60] w-[min(400px,calc(100vw-2rem))] bg-surface-container-highest/60 backdrop-blur-2xl border-t border-x border-white/20 rounded-t-[40px] transition-all duration-500 cursor-pointer",
          trayOpen ? "h-[60vh]" : "h-20 translate-y-2 hover:translate-y-0"
        )}
        onClick={() => !trayOpen && setTrayOpen(true)}
        onKeyDown={() => {}}
        role="button"
        tabIndex={0}
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-1.5 bg-white/20 rounded-full" />
        <div className="flex items-center justify-between px-8 h-20">
          <div className="flex items-center gap-3">
            <MaterialIcon name="inventory_2" />
            <span className="font-label-sm uppercase tracking-widest">Task List</span>
          </div>
          <span className="px-3 py-1 bg-tertiary-fixed-dim text-on-tertiary-fixed font-bold rounded-full text-xs">
            {unscheduled.length}
          </span>
          {trayOpen && (
            <button
              type="button"
              className="text-on-surface-variant text-xs"
              onClick={(e) => {
                e.stopPropagation();
                setTrayOpen(false);
              }}
            >
              Close
            </button>
          )}
        </div>
        {trayOpen && (
          <div className="p-6 space-y-4 max-h-[calc(60vh-5rem)] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            {unscheduled.length === 0 ? (
              <p className="text-on-surface-variant text-sm text-center py-8">No unscheduled tasks.</p>
            ) : (
              unscheduled.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => {
                    setEditingTask(task);
                    setTaskModalOpen(true);
                  }}
                  className="w-full bg-white/5 p-4 rounded-2xl border border-white/5 flex items-center justify-between hover:bg-white/10 transition-colors text-left"
                >
                  <div>
                    <p className="font-body-md text-primary">{task.title}</p>
                    <p className="font-label-sm text-on-surface-variant/50">{formatDuration(task.duration)}</p>
                  </div>
                  <MaterialIcon name="drag_handle" className="opacity-40" />
                </button>
              ))
            )}
            <Link href="/tasks" className="block text-center text-tertiary-fixed-dim text-label-sm font-bold pt-4">
              View full backlog →
            </Link>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          setEditingTask(null);
          setTaskModalOpen(true);
        }}
        className="fixed bottom-32 right-8 z-[70] w-16 h-16 bg-primary text-on-primary rounded-full shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all md:hidden"
      >
        <MaterialIcon name="add" />
      </button>

      <TaskModal key={taskModalOpen ? editingTask?.id ?? "new" : "closed"} open={taskModalOpen} task={editingTask} onClose={() => { setTaskModalOpen(false); setEditingTask(null); }} onSave={refreshData} />
      <EventModal key={eventModalOpen ? editingEvent?.id ?? "new" : "closed"} open={eventModalOpen} event={editingEvent} onClose={() => { setEventModalOpen(false); setEditingEvent(null); }} onSave={refreshData} />
    </AppShell>
  );
}

function TimelineRow({
  entry,
  index,
  onOpen,
}: {
  entry: TimelineEntry;
  index: number;
  onOpen: () => void;
}) {
  const reverse = index % 2 === 1;
  const isEvent = entry.kind === "event";
  const title = entry.kind === "event" ? entry.data.title : entry.data.title;
  const desc = entry.kind === "event" ? entry.data.description : entry.data.description;
  const badge = entry.kind === "task" ? PRIORITY_BADGE[entry.data.priority] : null;
  const isCompleted = entry.kind === "task" && entry.data.status === "COMPLETED";

  return (
    <div
      className={cn(
        "timeline-item-container relative flex flex-col md:flex-row items-center justify-between gap-12 group reveal-on-scroll",
        reverse && "md:flex-row-reverse"
      )}
    >
      <div className={cn("w-full md:w-[45%] hidden md:block", reverse ? "text-left" : "text-right")}>
        <div className={cn("flex items-center gap-2 text-tertiary-fixed-dim", reverse ? "" : "justify-end")}>
          <MaterialIcon name={isEvent ? "calendar_month" : "auto_awesome"} className="text-sm" />
          <span className="font-label-sm uppercase">{isEvent ? "Fixed Event" : "Scheduled Task"}</span>
        </div>
        <h3 className="font-headline-lg text-primary mt-2">{title}</h3>
        {desc && <p className="font-body-md text-on-surface-variant/70 mt-2">{desc}</p>}
      </div>
      <div className="relative z-10 w-12 h-12 bg-background border-4 border-white/10 rounded-full flex items-center justify-center shrink-0">
        <div className={cn("w-3 h-3 rounded-full", isEvent ? "bg-white/20" : "bg-tertiary-fixed-dim")} />
      </div>
      <div className="w-full md:w-[45%]">
        <button
          type="button"
          onClick={onOpen}
          className={cn(
            "timeline-card w-full text-left bg-white/5 backdrop-blur-3xl border border-dashed border-white/20 p-8 rounded-[40px] hover:bg-white/10 transition-all shadow-2xl",
            isCompleted && "task-completed",
            entry.kind === "task" && entry.data.status === "UNSCHEDULED" && "task-missed"
          )}
        >
          <div className="flex justify-between mb-4">
            <span className="font-label-sm text-on-surface-variant">{formatTimeRange(entry.start, entry.end)}</span>
            {badge && (
              <span className={cn("font-label-sm px-3 py-1 rounded-full text-[10px] uppercase", badge.className)}>
                {badge.label}
              </span>
            )}
          </div>
          <h3 className="font-headline-lg text-primary md:hidden">{title}</h3>
          {desc && <p className="font-body-md text-on-surface-variant/70 mt-2 md:hidden">{desc}</p>}
          <div className="flex gap-2 mt-4">
            <span className="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-[10px] text-on-surface-variant uppercase tracking-widest">
              {isEvent ? "Calendar" : formatDuration(entry.kind === "task" ? entry.data.duration : 0)}
            </span>
          </div>
        </button>
      </div>
    </div>
  );
}
