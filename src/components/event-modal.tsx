"use client";

import { useMemo, useState, FormEvent } from "react";
import { FixedEvent } from "@/types";
import { MaterialIcon } from "@/components/material-icon";

interface EventModalProps {
  open: boolean;
  event: FixedEvent | null;
  onClose: () => void;
  onSave: () => void;
}

export function EventModal({ open, event, onClose, onSave }: EventModalProps) {
  const defaultTimes = useMemo(() => {
    const now = new Date();
    now.setMinutes(0, 0, 0);
    const later = new Date(now);
    later.setHours(later.getHours() + 1);

    return {
      startTime: now.toISOString().slice(0, 16),
      endTime: later.toISOString().slice(0, 16),
    };
  }, []);

  const [title, setTitle] = useState(event?.title ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [startTime, setStartTime] = useState(
    event?.start_time ? new Date(event.start_time).toISOString().slice(0, 16) : defaultTimes.startTime
  );
  const [endTime, setEndTime] = useState(
    event?.end_time ? new Date(event.end_time).toISOString().slice(0, 16) : defaultTimes.endTime
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isEdit = !!event;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (new Date(endTime) <= new Date(startTime)) {
      setError("End time must be after start time.");
      return;
    }
    setLoading(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        start_time: new Date(startTime).toISOString(),
        end_time: new Date(endTime).toISOString(),
      };
      const res = await fetch(isEdit ? `/api/events/${event!.id}` : "/api/events", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save event.");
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
    if (!event || !confirm("Delete this event?")) return;
    setLoading(true);
    await fetch(`/api/events/${event.id}`, { method: "DELETE" });
    onSave();
    onClose();
    setLoading(false);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-md neo-glass rounded-xl border border-white/10 shadow-[0_50px_100px_-20px_rgba(0,0,0,0.8)]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-headline-lg text-primary">{isEdit ? "Edit Event" : "New Fixed Event"}</h2>
            {event?.is_google_synced && (
              <p className="text-tertiary-fixed-dim text-label-sm mt-0.5">Synced from Google Calendar</p>
            )}
          </div>
          <button type="button" onClick={onClose} className="text-on-surface-variant hover:text-primary">
            <MaterialIcon name="close" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && <p className="text-error text-label-sm bg-error-container/30 px-4 py-2 rounded-full">{error}</p>}
          <div className="space-y-2">
            <label className="font-label-sm text-on-surface-variant uppercase">Event Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full bg-white/5 border border-white/10 rounded-full px-6 py-3 text-on-surface outline-none focus:border-tertiary-fixed-dim"
            />
          </div>
          <div className="space-y-2">
            <label className="font-label-sm text-on-surface-variant uppercase">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-full px-6 py-3 text-on-surface outline-none focus:border-tertiary-fixed-dim"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="font-label-sm text-on-surface-variant uppercase">Start</label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="w-full bg-white/5 border border-white/10 rounded-full px-4 py-3 text-on-surface text-sm outline-none focus:border-tertiary-fixed-dim"
                style={{ colorScheme: "dark" }}
              />
            </div>
            <div className="space-y-2">
              <label className="font-label-sm text-on-surface-variant uppercase">End</label>
              <input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="w-full bg-white/5 border border-white/10 rounded-full px-4 py-3 text-on-surface text-sm outline-none focus:border-tertiary-fixed-dim"
                style={{ colorScheme: "dark" }}
              />
            </div>
          </div>
          <div className="flex items-center justify-between pt-2">
            {isEdit && !event?.is_google_synced ? (
              <button type="button" onClick={handleDelete} disabled={loading} className="text-error font-label-sm font-bold flex items-center gap-2">
                <MaterialIcon name="delete" className="text-sm" />
                Delete
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-3">
              <button type="button" onClick={onClose} className="px-6 py-2 text-on-surface-variant rounded-full">
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !title.trim()}
                className="px-6 py-2 bg-tertiary-fixed-dim text-on-tertiary-fixed font-bold rounded-full disabled:opacity-50"
              >
                {loading ? "Saving…" : isEdit ? "Save" : "Add Event"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
