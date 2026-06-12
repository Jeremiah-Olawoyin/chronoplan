"use client";

import { Plus, Clock, Calendar, CheckCircle2, Circle } from "lucide-react";
import { PRIORITY_STYLES, formatDuration, formatDeadline } from "@/lib/utils";
import { Task } from "@/types";

interface TaskBacklogProps {
  tasks: Task[];
  onAddTask: () => void;
  onTaskClick: (task: Task) => void;
  onTaskStatusChange: () => void;
}

export function TaskBacklog({ tasks, onAddTask, onTaskClick, onTaskStatusChange }: TaskBacklogProps) {
  const unscheduled = tasks.filter((t) => t.status === "UNSCHEDULED");
  const scheduled = tasks.filter((t) => t.status === "SCHEDULED");
  const completed = tasks.filter((t) => t.status === "COMPLETED");

  async function handleToggleComplete(task: Task, e: React.MouseEvent) {
    e.stopPropagation();
    const newStatus = task.status === "COMPLETED" ? "UNSCHEDULED" : "COMPLETED";
    await fetch(`/api/tasks/${task.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: newStatus }) });
    onTaskStatusChange();
  }

  return (
    <aside className="w-64 flex-shrink-0 border-l border-[#27272A] bg-[#18181B] flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#27272A]">
        <span className="text-[#A1A1AA] text-xs font-medium uppercase tracking-wider">Task Backlog</span>
        <button onClick={onAddTask} className="w-6 h-6 flex items-center justify-center bg-[#6366F1] hover:bg-[#4F46E5] rounded-md transition-colors">
          <Plus className="w-3.5 h-3.5 text-white" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-3">
        <Section label="Unscheduled" count={unscheduled.length} color="text-[#F97316]">
          {unscheduled.length === 0 ? <EmptyState message="No pending tasks" /> : unscheduled.map((t) => <TaskCard key={t.id} task={t} onClick={() => onTaskClick(t)} onToggle={(e) => handleToggleComplete(t, e)} />)}
        </Section>
        {scheduled.length > 0 && (
          <Section label="Scheduled" count={scheduled.length} color="text-[#38BDF8]">
            {scheduled.map((t) => <TaskCard key={t.id} task={t} onClick={() => onTaskClick(t)} onToggle={(e) => handleToggleComplete(t, e)} dimmed />)}
          </Section>
        )}
        {completed.length > 0 && (
          <Section label="Completed" count={completed.length} color="text-[#22C55E]">
            {completed.map((t) => <TaskCard key={t.id} task={t} onClick={() => onTaskClick(t)} onToggle={(e) => handleToggleComplete(t, e)} dimmed strikethrough />)}
          </Section>
        )}
      </div>
    </aside>
  );
}

function Section({ label, count, color, children }: { label: string; count: number; color: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center justify-between px-1 mb-1.5">
        <span className={`text-[10px] font-semibold uppercase tracking-wider ${color}`}>{label}</span>
        <span className="text-[10px] text-[#52525B] font-medium">{count}</span>
      </div>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return <div className="px-2 py-3 text-center"><p className="text-[#3F3F46] text-xs">{message}</p></div>;
}

function TaskCard({ task, onClick, onToggle, dimmed, strikethrough }: { task: Task; onClick: () => void; onToggle: (e: React.MouseEvent) => void; dimmed?: boolean; strikethrough?: boolean }) {
  const styles = PRIORITY_STYLES[task.priority];
  const isOverdue = task.status !== "COMPLETED" && new Date(task.deadline) < new Date();

  return (
    <div onClick={onClick} className={`group flex items-start gap-2 px-2.5 py-2 rounded-md border cursor-pointer transition-colors ${dimmed ? "border-transparent hover:border-[#27272A] hover:bg-[#09090B]/50" : `${styles.bg} ${styles.border} hover:opacity-90`}`}>
      <button onClick={onToggle} className="mt-0.5 flex-shrink-0 text-[#3F3F46] hover:text-[#6366F1] transition-colors">
        {task.status === "COMPLETED" ? <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" /> : <Circle className="w-3.5 h-3.5" />}
      </button>
      <div className="flex-1 min-w-0">
        <p className={`text-xs font-medium leading-snug truncate ${strikethrough ? "line-through text-[#52525B]" : "text-[#FAFAFA]"}`}>{task.title}</p>
        <div className="flex items-center gap-2 mt-1">
          <span className={`inline-flex items-center gap-1 text-[10px] font-medium ${styles.text} ${dimmed ? "opacity-60" : ""}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${styles.dot}`} />{styles.label}
          </span>
          <span className="text-[10px] text-[#52525B] flex items-center gap-0.5"><Clock className="w-2.5 h-2.5" />{formatDuration(task.duration)}</span>
          <span className={`text-[10px] flex items-center gap-0.5 ${isOverdue ? "text-[#EF4444]" : "text-[#52525B]"}`}><Calendar className="w-2.5 h-2.5" />{formatDeadline(task.deadline)}</span>
        </div>
      </div>
    </div>
  );
}
