export interface Task {
  id: string;
  title: string;
  description?: string;
  duration: number;
  deadline: string;
  priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  status: "UNSCHEDULED" | "SCHEDULED" | "COMPLETED";
  scheduled_start_time?: string;
  scheduled_end_time?: string;
  created_at?: string;
}

export interface FixedEvent {
  id: string;
  title: string;
  description?: string;
  start_time: string;
  end_time: string;
  is_google_synced: boolean;
}
