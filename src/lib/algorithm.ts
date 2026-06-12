/**
 * ChronoPlan — Deterministic Priority Scheduling Engine
 *
 * Algorithm:
 * 1. Fetch all fixed events for the user within the scheduling window.
 * 2. Invert the event list to produce a list of free time blocks.
 * 3. Fetch unscheduled tasks, sorted by composite weight:
 *    - Priority tier (CRITICAL=1, HIGH=2, MEDIUM=3, LOW=4)
 *    - Deadline proximity aging (tasks closer to their deadline score higher)
 * 4. Iteratively fit tasks into free blocks (first-fit, greedy).
 * 5. Persist allocated tasks back to the database.
 * 6. Return a summary: scheduled tasks + unschedulable overflow.
 *
 * All time handling uses UTC timestamps.
 */

import { PoolClient } from "pg";
import { addMinutes, isAfter, isBefore, differenceInHours } from "date-fns";

// ── Types ─────────────────────────────────────────────────────

export interface TimeBlock {
  start: Date;
  end: Date;
}

export interface DbFixedEvent {
  id: string;
  start_time: Date;
  end_time: Date;
  title: string;
}

export interface DbTask {
  id: string;
  title: string;
  duration: number; // minutes
  deadline: Date;
  priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  status: string;
  user_id: string;
}

export interface ScheduledTask {
  taskId: string;
  title: string;
  startTime: Date;
  endTime: Date;
  priority: string;
}

export interface AlgorithmResult {
  scheduled: ScheduledTask[];
  unschedulable: Array<{ taskId: string; title: string; reason: string }>;
  totalTasks: number;
  freeMinutesAvailable: number;
  requiredMinutes: number;
}

// ── Priority weight map ───────────────────────────────────────

const PRIORITY_WEIGHT: Record<string, number> = {
  CRITICAL: 1000,
  HIGH: 700,
  MEDIUM: 400,
  LOW: 200,
};

/**
 * Compute composite scheduling score.
 * Higher score = schedule sooner.
 * Aging factor: tasks within 24h of deadline get a significant boost.
 */
function computeScore(task: DbTask, now: Date): number {
  const base = PRIORITY_WEIGHT[task.priority] ?? 200;
  const hoursUntilDeadline = differenceInHours(task.deadline, now);

  // Starvation prevention: boost score as deadline approaches
  let agingBonus = 0;
  if (hoursUntilDeadline <= 0)  agingBonus = 500;  // overdue — highest urgency
  else if (hoursUntilDeadline <= 6)  agingBonus = 300;
  else if (hoursUntilDeadline <= 12) agingBonus = 200;
  else if (hoursUntilDeadline <= 24) agingBonus = 150;
  else if (hoursUntilDeadline <= 48) agingBonus = 80;
  else if (hoursUntilDeadline <= 72) agingBonus = 40;

  return base + agingBonus;
}

/**
 * Calculate free time blocks by inverting the fixed event list.
 * Merges overlapping events first, then produces gaps.
 */
export function calculateFreeBlocks(
  fixedEvents: TimeBlock[],
  windowStart: Date,
  windowEnd: Date,
  workdayStart = 7,  // 7 AM
  workdayEnd = 22    // 10 PM
): TimeBlock[] {
  const freeBlocks: TimeBlock[] = [];

  // Build a list of "busy" blocks per day within the window
  const current = new Date(windowStart);
  current.setHours(0, 0, 0, 0);

  while (isBefore(current, windowEnd)) {
    const dayStart = new Date(current);
    dayStart.setHours(workdayStart, 0, 0, 0);
    const dayEnd = new Date(current);
    dayEnd.setHours(workdayEnd, 0, 0, 0);

    // Clip to window bounds
    const effectiveStart = isAfter(dayStart, windowStart) ? dayStart : windowStart;
    const effectiveEnd = isBefore(dayEnd, windowEnd) ? dayEnd : windowEnd;

    if (isAfter(effectiveEnd, effectiveStart)) {
      // Events that overlap this day
      const dayEvents = fixedEvents
        .filter(
          (e) => isBefore(e.start, effectiveEnd) && isAfter(e.end, effectiveStart)
        )
        .map((e) => ({
          start: isAfter(e.start, effectiveStart) ? e.start : effectiveStart,
          end: isBefore(e.end, effectiveEnd) ? e.end : effectiveEnd,
        }))
        .sort((a, b) => a.start.getTime() - b.start.getTime());

      // Merge overlapping day events
      const merged: TimeBlock[] = [];
      for (const evt of dayEvents) {
        if (merged.length > 0 && !isAfter(evt.start, merged[merged.length - 1].end)) {
          merged[merged.length - 1].end = isAfter(evt.end, merged[merged.length - 1].end)
            ? evt.end
            : merged[merged.length - 1].end;
        } else {
          merged.push({ ...evt });
        }
      }

      // Produce gaps between merged events
      let cursor = effectiveStart;
      for (const busy of merged) {
        if (isAfter(busy.start, cursor)) {
          freeBlocks.push({ start: new Date(cursor), end: new Date(busy.start) });
        }
        if (isAfter(busy.end, cursor)) cursor = new Date(busy.end);
      }
      if (isBefore(cursor, effectiveEnd)) {
        freeBlocks.push({ start: new Date(cursor), end: new Date(effectiveEnd) });
      }
    }

    current.setDate(current.getDate() + 1);
  }

  return freeBlocks;
}

/**
 * Main scheduling engine.
 * Runs inside a database transaction for atomic updates.
 */
export async function runSchedulingEngine(
  client: PoolClient,
  userId: string,
  windowStart: Date,
  windowEnd: Date
): Promise<AlgorithmResult> {
  const now = new Date();

  // 1. Fetch fixed events
  const eventsResult = await client.query<DbFixedEvent>(
    `SELECT id, start_time, end_time, title FROM fixed_events
     WHERE user_id = $1 AND start_time < $3 AND end_time > $2
     ORDER BY start_time ASC`,
    [userId, windowStart.toISOString(), windowEnd.toISOString()]
  );

  const fixedEvents: TimeBlock[] = eventsResult.rows.map((e) => ({
    start: new Date(e.start_time),
    end: new Date(e.end_time),
  }));

  // 2. Calculate free blocks
  const freeBlocks = calculateFreeBlocks(fixedEvents, windowStart, windowEnd);
  const freeMinutesAvailable = freeBlocks.reduce(
    (sum, b) => sum + (b.end.getTime() - b.start.getTime()) / 60_000,
    0
  );

  // 3. Fetch unscheduled tasks with deadline within window (+ a buffer for urgency)
  const tasksResult = await client.query<DbTask>(
    `SELECT * FROM tasks
     WHERE user_id = $1 AND status = 'UNSCHEDULED'
     ORDER BY
       CASE priority
         WHEN 'CRITICAL' THEN 1
         WHEN 'HIGH'     THEN 2
         WHEN 'MEDIUM'   THEN 3
         WHEN 'LOW'      THEN 4
       END ASC,
       deadline ASC`,
    [userId]
  );

  const tasks = tasksResult.rows;
  const requiredMinutes = tasks.reduce((sum, t) => sum + t.duration, 0);

  // 4. Sort by composite score (priority + aging)
  const sortedTasks = [...tasks].sort(
    (a, b) => computeScore(b, now) - computeScore(a, now)
  );

  // 5. Greedy first-fit allocation
  // Clone free blocks so we can consume them
  const remainingBlocks: TimeBlock[] = freeBlocks.map((b) => ({ ...b }));

  const scheduled: ScheduledTask[] = [];
  const unschedulable: AlgorithmResult["unschedulable"] = [];

  for (const task of sortedTasks) {
    const durationMs = task.duration * 60_000;
    let allocated = false;

    for (const block of remainingBlocks) {
      const blockDurationMs = block.end.getTime() - block.start.getTime();
      if (blockDurationMs >= durationMs) {
        const taskStart = new Date(block.start);
        const taskEnd = addMinutes(taskStart, task.duration);

        // Check: task must end before its deadline
        if (isAfter(taskEnd, task.deadline)) {
          continue; // Try next block
        }

        // Allocate
        scheduled.push({
          taskId: task.id,
          title: task.title,
          startTime: taskStart,
          endTime: taskEnd,
          priority: task.priority,
        });

        // Update task in DB
        await client.query(
          `UPDATE tasks
           SET status = 'SCHEDULED',
               scheduled_start_time = $1,
               scheduled_end_time = $2
           WHERE id = $3 AND user_id = $4`,
          [taskStart.toISOString(), taskEnd.toISOString(), task.id, userId]
        );

        // Consume the allocated portion from the block
        block.start = taskEnd;
        allocated = true;
        break;
      }
    }

    if (!allocated) {
      const reason =
        task.duration > freeMinutesAvailable
          ? "No single free block is long enough to fit this task before its deadline."
          : "No available slot before the task deadline.";
      unschedulable.push({ taskId: task.id, title: task.title, reason });
    }
  }

  return {
    scheduled,
    unschedulable,
    totalTasks: tasks.length,
    freeMinutesAvailable,
    requiredMinutes,
  };
}
