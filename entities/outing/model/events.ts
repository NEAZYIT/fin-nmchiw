import type { Plan, ReplyLanguage, Source } from "./schemas";

export type ActivityEventType =
  | "run.started"
  | "task.started"
  | "task.completed"
  | "task.failed"
  | "tool.started"
  | "tool.completed"
  | "tool.failed"
  | "search.sources"
  | "text.delta"
  | "text.done"
  | "openui.delta"
  | "plan.preview"
  | "plan.committed"
  | "conversation.updated"
  | "run.completed"
  | "run.failed";

export interface WebSearchStepPayload {
  id: string;
  label: string;
  query?: string;
  brand?: string;
  meta?: string;
  resultsCount?: number;
  agent?: "Orchestrator" | "Discovery" | "Geo" | "Budget" | "Planner";
  sources?: Array<{
    id: string;
    title: string;
    domain: string;
    url: string;
    snippet?: string;
  }>;
}

export interface ActivityEvent {
  runId: string;
  sequence: number;
  timestamp: string;
  type: ActivityEventType;
  taskId?: string;
  toolCallId?: string;
  label?: string;
  agent?: string;
  payload?: unknown;
}

export interface PlanCommittedPayload {
  plan: Plan;
  summary: string;
  sources: Source[];
  replyLanguage?: ReplyLanguage;
}
