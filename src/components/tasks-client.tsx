"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { TaskModal } from "@/components/task-modal";
import { MaterialIcon } from "@/components/material-icon";
import { Task } from "@/types";
import { PRIORITY_BADGE, statusLabel } from "@/lib/design-priority";
import { formatDuration, formatDeadline } from "@/lib/utils";
import { cn } from "@/lib/utils";

export function TasksClient({
  initialTasks,
  userName,
}: {
  initialTasks: Task[];
  userName?: string;
}) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [viewMode, setViewMode] = useState<"card" | "list">("card");
  const [scheduling, setScheduling] = useState(false);

  const refreshTasks = useCallback(async () => {
    const res = await fetch("/api/tasks");
    if (res.ok) {
      const { tasks: t } = await res.json();
      setTasks(t);
    }
  }, []);

  async function handleOptimize() {
    setScheduling(true);
    try {
      await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ windowDays: 7 }),
      });
      await refreshTasks();
    } finally {
      setScheduling(false);
    }
  }

  async function handleToggleComplete(task: Task, e: React.MouseEvent) {
    e.stopPropagation();
    await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: task.status === "COMPLETED" ? "UNSCHEDULED" : "COMPLETED",
      }),
    });
    await refreshTasks();
  }

  async function handleDelete(taskId: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (!confirm("Delete this task?")) return;
    await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
    await refreshTasks();
  }

  const totalMinutes = tasks.reduce((s, t) => s + t.duration, 0);
  const completedCount = tasks.filter((t) => t.status === "COMPLETED").length;
  const donePct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;
  const totalHours = (totalMinutes / 60).toFixed(0);

  const topBar = (
    <header className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-6 md:px-container-padding py-4 max-w-7xl mx-auto bg-white/10 backdrop-blur-3xl rounded-full mt-4 mx-4 border border-white/20 shadow-2xl shadow-black/40">
      <Link href="/dashboard" className="font-display-lg text-headline-lg-mobile tracking-tighter text-primary">
        ChronoPlan
      </Link>
      <div className="flex items-center gap-6">
        <div className="hidden md:flex gap-8">
          <Link href="/dashboard" className="text-on-surface-variant font-body-md hover:text-primary px-4 py-2 rounded-full">
            Planner
          </Link>
          <span className="text-primary font-bold font-body-md px-4 py-2 rounded-full">Tasks</span>
          <Link href="/settings" className="text-on-surface-variant font-body-md hover:text-primary px-4 py-2 rounded-full">
            Settings
          </Link>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingTask(null);
            setModalOpen(true);
          }}
          className="bg-tertiary-fixed-dim text-on-tertiary-fixed px-4 py-1.5 rounded-full font-bold text-label-sm flex items-center gap-2 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-tertiary/20"
        >
          <MaterialIcon name="upload_file" className="text-[18px]" />
          <span className="hidden sm:inline">Upload Task Details</span>
        </button>
      </div>
    </header>
  );

  return (
    <AppShell activePage="tasks" userName={userName} topBar={topBar}>
      <div className="grain fixed inset-0 pointer-events-none z-[1] opacity-[0.03]" style={{ backgroundImage: "url(https://www.transparenttextures.com/patterns/asfalt-dark.png)" }} />
      <main className="md:ml-0 min-h-screen pt-32 pb-40 px-6 md:px-container-padding relative z-10">
        <div className="max-w-6xl mx-auto">
          <section className="mb-16 flex flex-col md:flex-row justify-between items-end gap-8">
            <div>
              <h1 className="font-display-lg text-primary mb-4 leading-tight">
                Task <br />
                <span className="text-tertiary-fixed-dim">List</span>
              </h1>
              <p className="font-body-lg text-on-surface-variant max-w-xl">
                A simple list of your next tasks. Switch views to see a list or cards.
              </p>
            </div>
            <div className="flex flex-col items-end gap-4">
              <div className="flex gap-4">
                <div className="neo-glass px-6 py-4 rounded-xl flex flex-col items-center">
                  <span className="text-label-sm uppercase opacity-50 mb-1">TASK TIME</span>
                  <span className="font-headline-lg text-tertiary-fixed-dim">{totalHours}h</span>
                </div>
                <div className="neo-glass px-6 py-4 rounded-xl flex flex-col items-center">
                  <span className="text-label-sm uppercase opacity-50 mb-1">Done</span>
                  <span className="font-headline-lg text-primary">{donePct}%</span>
                </div>
              </div>
              <div className="neo-glass p-1 rounded-full flex items-center">
                <button
                  type="button"
                  onClick={() => setViewMode("card")}
                  className={cn(
                    "px-6 py-2 rounded-full text-label-sm font-bold transition-all",
                    viewMode === "card" ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-primary"
                  )}
                >
                  Card View
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={cn(
                    "px-6 py-2 rounded-full text-label-sm font-bold transition-all",
                    viewMode === "list" ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-primary"
                  )}
                >
                  List View
                </button>
              </div>
            </div>
          </section>

          {tasks.length === 0 ? (
            <div className="neo-glass rounded-xl p-16 text-center">
              <p className="font-body-lg text-on-surface-variant mb-6">No tasks yet.</p>
              <button
                type="button"
                onClick={() => {
                  setEditingTask(null);
                  setModalOpen(true);
                }}
                className="px-8 py-4 bg-tertiary-fixed-dim text-on-tertiary-fixed rounded-full font-bold"
              >
                Add your first task
              </button>
            </div>
          ) : viewMode === "card" ? (
            <div className="masonry-grid">
              {tasks.map((task, index) => {
                const badge = PRIORITY_BADGE[task.priority];
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => {
                      setEditingTask(task);
                      setModalOpen(true);
                    }}
                    className="neo-glass-card rounded-xl p-8 flex flex-col gap-6 text-left gravity-fall visible"
                    style={{ gridRow: `span ${28 + (index % 3) * 4}`, animationDelay: `${index * 0.1}s` }}
                  >
                    <div className="flex justify-between items-start">
                      <span className={cn("text-label-sm px-4 py-1.5 rounded-full", badge.className)}>{badge.label}</span>
                      <MaterialIcon name="more_vert" className="opacity-40" />
                    </div>
                    <h3 className={cn("font-headline-lg text-primary", task.status === "COMPLETED" && "line-through opacity-60")}>{task.title}</h3>
                    {task.description && (
                      <p className="font-body-md text-on-surface-variant flex-grow">{task.description}</p>
                    )}
                    <div className="mt-auto pt-6 border-t border-white/5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MaterialIcon name="schedule" className="text-tertiary-fixed-dim text-sm" />
                        <span className="text-label-sm">{formatDuration(task.duration)}</span>
                      </div>
                      <span className="text-label-sm text-on-surface-variant">{formatDeadline(task.deadline)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto pb-8">
              <table className="logic-table">
                <thead>
                  <tr className="!bg-transparent">
                    <th className="font-label-sm uppercase tracking-widest">Task Name</th>
                    <th className="font-label-sm uppercase tracking-widest">Importance</th>
                    <th className="font-label-sm uppercase tracking-widest">Time</th>
                    <th className="font-label-sm uppercase tracking-widest">Due Date</th>
                    <th className="font-label-sm uppercase tracking-widest">Status</th>
                    <th className="w-16" />
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task) => {
                    const badge = PRIORITY_BADGE[task.priority];
                    return (
                      <tr
                        key={task.id}
                        onClick={() => {
                          setEditingTask(task);
                          setModalOpen(true);
                        }}
                      >
                        <td className={cn("font-bold text-primary", task.status === "COMPLETED" && "line-through opacity-60")}>{task.title}</td>
                        <td>
                          <span className={cn("px-3 py-1 rounded-full text-[10px]", badge.className)}>{badge.label}</span>
                        </td>
                        <td className="text-on-surface-variant">{formatDuration(task.duration)}</td>
                        <td className="text-on-surface-variant">
                          {new Date(task.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </td>
                        <td>
                          <span className="flex items-center gap-2 text-primary">
                            {task.status === "COMPLETED" && <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />}
                            {statusLabel(task.status)}
                          </span>
                        </td>
                        <td>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={(e) => handleToggleComplete(task, e)}
                              className="material-symbols-outlined text-sm opacity-60 hover:opacity-100"
                            >
                              {task.status === "COMPLETED" ? "check_circle" : "circle"}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDelete(task.id, e)}
                              className="material-symbols-outlined text-sm opacity-60 hover:text-error"
                            >
                              delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-50 md:left-[calc(50%+9rem)]">
        <div className="neo-glass flex items-center gap-2 p-2 rounded-full shadow-[0_30px_60px_-10px_rgba(0,0,0,0.8)] border border-white/20">
          <button
            type="button"
            onClick={handleOptimize}
            disabled={scheduling}
            className="flex items-center gap-3 px-6 md:px-8 py-4 bg-tertiary-fixed-dim text-on-tertiary-fixed rounded-full font-bold hover:scale-105 transition-transform active:scale-95 disabled:opacity-50"
          >
            <MaterialIcon name="auto_fix_high" filled className="text-lg" />
            <span>{scheduling ? "Arranging…" : "Arrange tasks..."}</span>
          </button>
          <div className="h-10 w-px bg-white/10 mx-2 hidden sm:block" />
          <button
            type="button"
            onClick={() => {
              setEditingTask(null);
              setModalOpen(true);
            }}
            className="material-symbols-outlined p-4 text-primary hover:bg-white/10 transition-colors rounded-full"
          >
            add
          </button>
        </div>
      </div>

      <TaskModal key={modalOpen ? editingTask?.id ?? "new" : "closed"} open={modalOpen} task={editingTask} onClose={() => { setModalOpen(false); setEditingTask(null); }} onSave={refreshTasks} />
    </AppShell>
  );
}
