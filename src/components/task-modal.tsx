"use client";

import { useMemo, useState, FormEvent } from "react";
import { Task } from "@/types";
import { MaterialIcon } from "@/components/material-icon";
import { cn } from "@/lib/utils";

interface TaskModalProps {
  open: boolean;
  task: Task | null;
  onClose: () => void;
  onSave: () => void;
}

const PRIORITIES = ["CRITICAL", "HIGH", "MEDIUM", "LOW"] as const;
const PRIORITY_LABELS: Record<string, string> = {
  CRITICAL: "Critical",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};

export function TaskModal({ open, task, onClose, onSave }: TaskModalProps) {
  const defaultDeadline = useMemo(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(23, 59, 0, 0);
    return tomorrow.toISOString().slice(0, 16);
  }, []);

  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [duration, setDuration] = useState(task?.duration ?? 60);
  const [deadline, setDeadline] = useState(
    task?.deadline ? new Date(task.deadline).toISOString().slice(0, 16) : defaultDeadline
  );
  const [priority, setPriority] = useState<"CRITICAL" | "HIGH" | "MEDIUM" | "LOW">(task?.priority ?? "MEDIUM");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isEdit = !!task;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        duration: Number(duration),
        deadline: new Date(deadline).toISOString(),
        priority,
      };
      const res = await fetch(isEdit ? `/api/tasks/${task!.id}` : "/api/tasks", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save task.");
        return;
      }
      onSave();
      onClose();
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!task || !confirm("Delete this task?")) return;
    setLoading(true);
    await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
    onSave();
    onClose();
    setLoading(false);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md neo-glass rounded-xl shadow-[0_50px_100px_-20px_rgba(0,0,0,0.8)] border border-white/10">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h2 className="font-headline-lg text-primary">{isEdit ? "Edit Task" : "New Task"}</h2>
          <button type="button" onClick={onClose} className="text-on-surface-variant hover:text-primary transition-colors">
            <MaterialIcon name="close" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <p className="text-error text-label-sm bg-error-container/30 px-4 py-2 rounded-full">{error}</p>
          )}
          <div className="space-y-2">
            <label className="font-label-sm text-on-surface-variant uppercase">Task Name</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="e.g. Write Chapter 4"
              className="w-full bg-white/5 border border-white/10 rounded-full px-6 py-3 text-on-surface focus:border-tertiary-fixed-dim focus:ring-0 outline-none"
            />
          </div>
          <div className="space-y-2">
            <label className="font-label-sm text-on-surface-variant uppercase">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-3 text-on-surface focus:border-tertiary-fixed-dim focus:ring-0 outline-none resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="font-label-sm text-on-surface-variant uppercase">Duration (min)</label>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                min={5}
                max={480}
                step={5}
                required
                className="w-full bg-white/5 border border-white/10 rounded-full px-6 py-3 text-on-surface focus:border-tertiary-fixed-dim outline-none"
              />
            </div>
            <div className="space-y-2">
              <label className="font-label-sm text-on-surface-variant uppercase">Deadline</label>
              <input
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                required
                className="w-full bg-white/5 border border-white/10 rounded-full px-4 py-3 text-on-surface focus:border-tertiary-fixed-dim outline-none text-sm"
                style={{ colorScheme: "dark" }}
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="font-label-sm text-on-surface-variant uppercase">Priority</label>
            <div className="grid grid-cols-4 gap-2">
              {PRIORITIES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={cn(
                    "py-2 rounded-full border text-xs font-semibold transition-all",
                    priority === p
                      ? "bg-tertiary-fixed-dim text-on-tertiary-fixed border-tertiary-fixed-dim"
                      : "bg-white/5 border-white/10 text-on-surface-variant hover:border-white/20"
                  )}
                >
                  {PRIORITY_LABELS[p]}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between pt-2">
            {isEdit ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={loading}
                className="flex items-center gap-2 text-error text-label-sm font-bold hover:underline"
              >
                <MaterialIcon name="delete" className="text-sm" />
                Delete
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-3">
              <button type="button" onClick={onClose} className="px-6 py-2 text-on-surface-variant hover:text-primary rounded-full">
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !title.trim()}
                className="px-6 py-2 bg-tertiary-fixed-dim text-on-tertiary-fixed font-bold rounded-full disabled:opacity-50"
              >
                {loading ? "Saving…" : isEdit ? "Save" : "Add Task"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
