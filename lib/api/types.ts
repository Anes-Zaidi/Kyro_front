export type PlanningStyle = "structured" | "balanced" | "flexible";
export type PlanningMode = "daily" | "weekly" | "biweekly";

export type SubscriptionTier = "free" | "pro";
export type SubscriptionStatus =
  | "active"
  | "trialing"
  | "canceled"
  | "past_due";

export type BillingProviderName = "paddle" | "stripe";

export type Profile = {
  id: string;
  first_name: string;
  last_name: string | null;
  timezone: string | null;
  locale: string | null;
  planning_style: PlanningStyle | null;
  planning_mode: PlanningMode | null;
  weekly_plan_day: number | null;
  wake_up_time: string | null;
  sleep_time: string | null;
  preferred_work_start: string | null;
  preferred_work_end: string | null;
  subscription_tier: SubscriptionTier | null;
  subscription_status: SubscriptionStatus | null;
  trial_ends_at: string | null;
  billing_provider: BillingProviderName | null;
  billing_customer_id: string | null;
  billing_subscription_id: string | null;
  billing_price_id: string | null;
  billing_interval: "monthly" | "annual" | null;
  created_at: string | null;
  updated_at: string | null;
};

export type LifeArea = {
  id: string;
  user_id: string;
  name: string;
  color: string | null;
  icon: string | null;
  created_at: string | null;
};

export type TaskStatus =
  | "pending"
  | "scheduled"
  | "in_progress"
  | "completed"
  | "cancelled";

export type Task = {
  id: string;
  milestone_id: string;
  title: string;
  description: string | null;
  status: TaskStatus | null;
  importance: number | null;
  estimated_minutes: number | null;
  energy_level: "low" | "medium" | "high" | null;
  deadline: string | null;
  completed_at: string | null;
};

export type MilestoneStatus = "pending" | "in_progress" | "completed";

export type Milestone = {
  id: string;
  goal_id: string;
  title: string;
  description: string | null;
  status: MilestoneStatus | null;
  display_order: number | null;
  deadline: string | null;
  completed_at: string | null;
  tasks?: Task[];
};

export type GoalStatus = "active" | "paused" | "completed" | "archived";

export type Goal = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  why: string | null;
  status: GoalStatus | null;
  priority: number;
  progress: number | null;
  target_date: string | null;
  life_area_id: string | null;
  life_area?: Pick<LifeArea, "id" | "name" | "color" | "icon"> | null;
  milestones?: Milestone[];
  created_at: string | null;
};

export type ScheduleItemStatus =
  | "scheduled"
  | "completed"
  | "cancelled"
  | "missed";

export type ScheduleItem = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  start_at: string;
  end_at: string;
  status: ScheduleItemStatus | null;
  priority: number | null;
  ai_reason: string | null;
  task_id: string | null;
  calendar_event_id: string | null;
  locked: boolean | null;
};

export type CalendarEventType =
  | "meeting"
  | "class"
  | "appointment"
  | "travel"
  | "personal"
  | "other";

export type CalendarEvent = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  start_at: string;
  end_at: string;
  is_all_day: boolean | null;
  location: string | null;
  event_type: CalendarEventType | null;
};

export type BrainDumpClassification =
  | "goal"
  | "task"
  | "reminder"
  | "journal_entry"
  | "memory"
  | "idea"
  | "none";

export type BrainDumpClassificationStatus = "pending" | "completed" | "failed";

export type BrainDumpActionStatus =
  | "pending"
  | "auto_applied"
  | "confirmed"
  | "dismissed"
  | "failed";

export type BrainDumpItem = {
  id: string;
  brain_dump_id: string;
  user_id: string;
  content: string;
  classification: BrainDumpClassification;
  reasoning: string | null;
  suggested_title: string | null;
  suggest_reminder_at: string | null;
  suggested_goal_id: string | null;
  action_status: BrainDumpActionStatus;
  linked_entity_id: string | null;
  linked_entity_type: string | null;
  sort_order: number;
  created_at: string | null;
};

export type BrainDump = {
  id: string;
  user_id: string;
  raw_content: string;
  classification_status: BrainDumpClassificationStatus | null;
  classification_error: string | null;
  created_at: string | null;
  items: BrainDumpItem[];
};

export type IdeaStatus = "saved" | "exploring" | "archived" | "promoted";
export type IdeaSource = "manual" | "brain_dump";

export type Idea = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  status: IdeaStatus;
  source: IdeaSource;
  source_brain_dump_item_id: string | null;
  life_area_id: string | null;
  promoted_goal_id: string | null;
  promoted_task_id: string | null;
  column_id: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type JournalEntry = {
  id: string;
  user_id: string;
  content: string;
  mood: string | null;
  linked_goal_id: string | null;
  linked_schedule_item_id: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type ReminderStatus = "pending" | "completed" | "snoozed" | "dismissed";

export type IntegrationSource =
  | "manual"
  | "google_calendar"
  | "notion"
  | "todoist"
  | "trello";

export type Reminder = {
  id: string;
  user_id: string;
  content: string;
  status: ReminderStatus | null;
  remind_at: string | null;
  recurrence: string | null;
  linked_goal_id: string | null;
  source_brain_dump_id: string | null;
  integration_source: IntegrationSource | null;
  external_id: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type GoalTask = Task & {
  milestones?: {
    id: string;
    title: string;
    goal_id: string;
    goals?: { id: string; title: string };
  };
};

export type TasksResponse = {
  goalTasks: GoalTask[];
  reminders: Reminder[];
  inbox: {
    goal_id: string;
    milestone_id: string;
  };
};

export type IntegrationProviderName =
  | "google_calendar"
  | "notion"
  | "todoist"
  | "trello";

export type IntegrationStatus = {
  provider: IntegrationProviderName;
  connected: boolean;
  needs_reauth: boolean;
  last_sync_at: string | null;
  last_sync_error: string | null;
  available: boolean;
};

export type NotificationChannel = "email" | "push";

export type NotificationTrigger =
  | "reminder"
  | "plan_ready"
  | "deadline"
  | "daily_digest"
  | "evening_reflection";

export type NotificationPreference = {
  id: string;
  user_id: string;
  channel: NotificationChannel;
  trigger_type: NotificationTrigger;
  enabled: boolean | null;
  created_at: string | null;
  updated_at: string | null;
};

export type NotificationConfig = {
  push_enabled: boolean;
  vapid_public_key: string | null;
};

export type PreferenceCategory =
  | "timing"
  | "energy"
  | "pacing"
  | "communication_style"
  | "goal_approach"
  | "other";

export type LearnedPreference = {
  id: string;
  user_id: string;
  category: PreferenceCategory;
  insight: string;
  confidence: number | null;
  source: string;
  active: boolean | null;
  created_at: string | null;
};

export type FollowUpOption = {
  id: string;
  label: string;
  action: string;
  payload?: Record<string, unknown>;
};

export type FollowUpPrompt = {
  id: string;
  question?: string;
  options: FollowUpOption[];
  allowFreeText: boolean;
  expiresAfterTurns?: number;
};

/**
 * Whitelisted UI blocks the Today assistant may emit into the chat thread.
 * Mirror of `Backend/src/lib/chat-parts.ts`. Never free-form HTML.
 */
export type ChatPart =
  | { type: "text"; content: string }
  | { type: "follow_up"; prompt: FollowUpPrompt }
  | { type: "brain_dump_items"; brainDumpId: string; itemIds: string[] }
  | { type: "schedule_summary"; blockCount: number; summary?: string }
  | {
      type: "status";
      kind: "sorting" | "planning" | "done" | "error";
      message: string;
    };

export type TodayChatResponse = {
  reply: string;
  parts?: ChatPart[];
  planning?: unknown;
  planningError?: string;
  scheduleCount?: number;
  followUp?: FollowUpPrompt | null;
  planChanged?: boolean;
  brainDumpId?: string;
  intentResolved?: "unload" | "companion" | "plan";
  intentVia?: "hint" | "heuristic" | "llm" | "fallback";
};

export type TodayResponse = {
  profile: Profile | null;
  schedule: ScheduleItem[];
  priorities: (Task & {
    milestones?: { title: string; goals?: { title: string } };
  })[];
  preferences: LearnedPreference[];
};
