export type TourPageId =
  | "today"
  | "calendar"
  | "tasks"
  | "goals"
  | "me"
  | "settings";

export type TourStepSide = "top" | "bottom" | "left" | "right";

export type TourStep = {
  anchor: string;
  title: string;
  body: string;
  side?: TourStepSide;
};

export type TourDefinition = {
  pageId: TourPageId;
  route: string;
  label: string;
  chainNext?: TourPageId;
  steps: TourStep[];
};

export const TOUR_CHAIN: TourPageId[] = [
  "today",
  "calendar",
  "tasks",
  "goals",
  "me",
  "settings",
];

export const TOUR_REGISTRY: Record<TourPageId, TourDefinition> = {
  today: {
    pageId: "today",
    route: "/today",
    label: "Today",
    chainNext: "calendar",
    steps: [
      {
        anchor: "today-chat",
        title: "Talk to Kyro",
        body: "Tell me what's changed — a moved meeting, a new priority — and I'll adjust your day.",
        side: "top",
      },
      {
        anchor: "today-context",
        title: "Your plan for today",
        body: "Your schedule and top priorities live here. Check things off as you go.",
        side: "left",
      },
      {
        anchor: "today-tabs",
        title: "Brain dump & journal",
        body: "Drop thoughts anytime in Brain Dump, or reflect on your day in Journal.",
        side: "bottom",
      },
    ],
  },
  calendar: {
    pageId: "calendar",
    route: "/calendar",
    label: "Calendar",
    chainNext: "tasks",
    steps: [
      {
        anchor: "calendar-grid",
        title: "Your week at a glance",
        body: "See Kyro's plan alongside your events. Drag and explore your week here.",
        side: "bottom",
      },
      {
        anchor: "calendar-sync",
        title: "Google Calendar",
        body: "Connect Google Calendar to import events and export your Kyro schedule.",
        side: "left",
      },
    ],
  },
  tasks: {
    pageId: "tasks",
    route: "/tasks",
    label: "Tasks",
    chainNext: "goals",
    steps: [
      {
        anchor: "tasks-filters",
        title: "Filter & organize",
        body: "Switch views, group by goal or energy, and sort by deadline or importance.",
        side: "bottom",
      },
      {
        anchor: "tasks-list",
        title: "Your task list",
        body: "Everything you need to do — from goals and reminders — in one place.",
        side: "top",
      },
      {
        anchor: "tasks-add",
        title: "Add tasks & reminders",
        body: "Create a quick reminder or link a task to a goal.",
        side: "left",
      },
    ],
  },
  goals: {
    pageId: "goals",
    route: "/goals",
    label: "Goals",
    chainNext: "me",
    steps: [
      {
        anchor: "goals-list",
        title: "Your goals",
        body: "Track what matters long-term. Each goal can have milestones and tasks.",
        side: "bottom",
      },
      {
        anchor: "goals-breakdown",
        title: "AI breakdown",
        body: "Let Kyro break a goal into milestones and tasks with one click.",
        side: "left",
      },
      {
        anchor: "goals-areas",
        title: "Life areas",
        body: "Organize goals by area — work, health, personal — whatever fits your life.",
        side: "bottom",
      },
    ],
  },
  me: {
    pageId: "me",
    route: "/me",
    label: "Me",
    chainNext: "settings",
    steps: [
      {
        anchor: "me-rhythm",
        title: "Your energy rhythm",
        body: "Kyro plans around when you're most focused. Adjust your wake and work times anytime.",
        side: "bottom",
      },
      {
        anchor: "me-style",
        title: "Planning style",
        body: "Structured, balanced, or flexible — this shapes how full your days feel.",
        side: "left",
      },
      {
        anchor: "me-areas",
        title: "Life areas & preferences",
        body: "Manage your life areas and see what Kyro learns about how you work.",
        side: "top",
      },
    ],
  },
  settings: {
    pageId: "settings",
    route: "/settings",
    label: "Settings",
    steps: [
      {
        anchor: "settings-profile",
        title: "Your profile",
        body: "Update your name, timezone, and account details.",
        side: "bottom",
      },
      {
        anchor: "settings-notifications",
        title: "Notifications",
        body: "Choose how Kyro reaches you — reminders, plan ready, daily digest.",
        side: "top",
      },
      {
        anchor: "settings-tours",
        title: "Replay tours",
        body: "Come back here anytime to replay a product tour.",
        side: "top",
      },
    ],
  },
};

export function pageIdFromPath(pathname: string): TourPageId | null {
  for (const tour of Object.values(TOUR_REGISTRY)) {
    if (pathname === tour.route || pathname.startsWith(`${tour.route}/`)) {
      return tour.pageId;
    }
  }
  return null;
}

export function getChainNext(pageId: TourPageId): TourPageId | null {
  return TOUR_REGISTRY[pageId].chainNext ?? null;
}
