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
  // v1.1: calendar tour
  // "calendar",
  "tasks",
  "goals",
  "me",
  "settings",
];

export const TOUR_REGISTRY: Record<TourPageId, TourDefinition> = {
  today: {
    pageId: "today",
    route: "/today",
    label: "Home",
    chainNext: "tasks",
    steps: [
      {
        anchor: "unload-composer",
        title: "Unload your head",
        body: "Drop thoughts, tasks, and ideas in one go. Kyro sorts them — you confirm what matters.",
        side: "bottom",
      },
      {
        anchor: "unload-composer",
        title: "Watch Kyro sort it",
        body: "Here’s what an unload might look like — Kyro reads the mess and suggests where each piece belongs.",
        side: "bottom",
      },
      {
        anchor: "brain-dump-items",
        title: "Review and confirm",
        body: "Each item gets a label — task, idea, goal, reminder, or journal. Confirm what you want to keep.",
        side: "top",
      },
      {
        anchor: "brain-dump-follow-up",
        title: "Quick clarifier",
        body: "Sometimes Kyro asks one follow-up before filing — like when a task should happen.",
        side: "top",
      },
      {
        anchor: "today-tabs",
        title: "Unload and reflect",
        body: "Unload captures what’s on your mind. Journal is for private reflection when you want it.",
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
        title: "Filter your board",
        body: "Switch between open and completed tasks, and search by title on the board.",
        side: "bottom",
      },
      {
        anchor: "tasks-inbox",
        title: "Inbox",
        body: "Quick captures land here first — drag them into a goal milestone when you're ready.",
        side: "right",
      },
      {
        anchor: "tasks-reminders-tab",
        title: "Reminders",
        body: "Time-based items live here. Kyro can email you when they're due — check Settings → Notifications.",
        side: "bottom",
      },
      {
        anchor: "tasks-list",
        title: "Goal swimlanes",
        body: "Each goal has milestone columns. Tasks live on the milestone they belong to.",
        side: "top",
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
        body: "Try breakdown on the demo goal — Kyro asks a few follow-ups, then creates milestones and tasks.",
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

/** Route (+ query) to open before starting a page tour. */
export function tourRouteForPage(pageId: TourPageId): string {
  switch (pageId) {
    case "today":
      return "/today?tab=brain-dump";
    case "tasks":
      return "/tasks";
    default:
      return TOUR_REGISTRY[pageId].route;
  }
}
