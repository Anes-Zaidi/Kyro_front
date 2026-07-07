import type { PlanningStyle } from "@/lib/api/types";
import { LAUNCH_MONTHLY_CREDITS } from "@/lib/launch-config";

export type PainId =
  | "forget_things"
  | "head_full"
  | "cant_break_down"
  | "dont_follow_through";

export type OnboardingAnswers = {
  firstName: string;
  lastName: string;
  timezone: string;
  painId: PainId | null;
  wakeTime: string;
  sleepTime: string;
  workStart: string;
  workEnd: string;
  planningStyle: PlanningStyle;
  goalTitle: string;
  goalWhy: string;
};

export const PAIN_OPTIONS: { id: PainId; label: string }[] = [
  { id: "forget_things", label: "I forget things I meant to do" },
  { id: "head_full", label: "My head feels full all the time" },
  { id: "cant_break_down", label: "Big goals feel impossible to start" },
  { id: "dont_follow_through", label: "I start strong but don't follow through" },
];

export const PLANNING_STYLE_LABELS: Record<PlanningStyle, string> = {
  structured: "Structured",
  balanced: "Balanced",
  flexible: "Flexible",
};

function formatTime12h(time: string): string {
  const [h, m] = time.split(":").map(Number);
  if (Number.isNaN(h)) return time;
  const period = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m ?? 0).padStart(2, "0")} ${period}`;
}

export function painStat(painId: PainId | null): {
  headline: string;
  body: string;
} {
  switch (painId) {
    case "forget_things":
      return {
        headline: "Most people capture 4–6 forgotten items in their first unload",
        body: `Reminders and tasks stop living in your head. You'll get ${LAUNCH_MONTHLY_CREDITS} AI credits/month free during launch.`,
      };
    case "head_full":
      return {
        headline: "One 3-minute unload often clears what took hours to carry",
        body: `Kyro sorts the noise into tasks, ideas, goals, and reminders — so you can breathe again. ${LAUNCH_MONTHLY_CREDITS} credits/month free right now.`,
      };
    case "cant_break_down":
      return {
        headline: "A single goal usually becomes 3–5 concrete next steps",
        body: `Kyro breaks ambition into milestones and tasks you can actually start. Free during launch with ${LAUNCH_MONTHLY_CREDITS} credits/month.`,
      };
    case "dont_follow_through":
      return {
        headline: "A daily Unload → Review → Act loop changes follow-through",
        body: `Small reviews beat big resolutions. ${LAUNCH_MONTHLY_CREDITS} AI credits/month free while we're in launch.`,
      };
    default:
      return {
        headline: "Your first unload is where Kyro clicks",
        body: `You'll get ${LAUNCH_MONTHLY_CREDITS} AI credits/month free during launch.`,
      };
  }
}

/** @deprecated use painStat */
export const ahaStat = painStat;

export function futureVision(painId: PainId | null): string {
  switch (painId) {
    case "forget_things":
      return "You close your laptop knowing the dentist call, the gift idea, and the deadline are filed — not floating in the back of your mind at midnight.";
    case "head_full":
      return "You wake up without rehearsing your entire to-do list in the shower. Kyro holds it; you live your day.";
    case "cant_break_down":
      return "That big goal stops feeling vague. You open Kyro and see the next small step — already there, already scheduled.";
    case "dont_follow_through":
      return "You build momentum in minutes: unload, review, act. Progress becomes a rhythm, not a guilt trip.";
    default:
      return "You end most days lighter — not because you finished everything, but because nothing important slipped through.";
  }
}

export function kyroMessage(step: number, answers: OnboardingAnswers): string {
  const name = answers.firstName.trim() || "friend";

  switch (step) {
    case 0:
      return "Hey — I'm Kyro. You don't have to hold everything in your head anymore. Talk to me, and I'll help you sort the overwhelm into a plan you can actually live.";
    case 1:
      return "Let's make this personal. What should I call you — and where in the world are you? (I use your timezone so your days make sense.)";
    case 2:
      return "Be honest with me — what's weighing on you most right now?";
    case 3: {
      const stat = painStat(answers.painId);
      return `I hear you. ${stat.headline.toLowerCase()}. Here's what life can feel like once we're working together.`;
    }
    case 4:
      return `Thanks, ${name}. When does your day usually start — and when do you want to wind down? I'll plan around your rhythm.`;
    case 5:
      return `Got it — you're up around ${formatTime12h(answers.wakeTime)}. How full should your days feel? I'll match your style.`;
    case 6:
      return "What's one thing you'd regret not moving forward on? Even a rough answer is enough — we'll refine it together.";
    case 7:
      return "Alright — don't organize anything. Just talk. Dump everything on your mind and I'll sort it.";
    case 8:
      return "See that? You spoke — I sorted. That's us working as a team.";
    case 9:
      return "Here's the simple habit we'll build: Unload → Review → Act. Small loop, big difference.";
    case 10:
      return `I'm free during launch with ${LAUNCH_MONTHLY_CREDITS} credits/month. Ready to try this with me for the next 7 days?`;
    default:
      return "";
  }
}

export function summaryLines(answers: OnboardingAnswers): string[] {
  const lines = [
    "Your habit: Unload → Review → Act",
    `Rhythm: wake ${formatTime12h(answers.wakeTime)}, wind down ${formatTime12h(answers.sleepTime)}`,
    `Planning style: ${PLANNING_STYLE_LABELS[answers.planningStyle]}`,
  ];
  if (answers.goalTitle.trim()) {
    lines.push(`Focus: ${answers.goalTitle.trim()}`);
    if (answers.goalWhy.trim()) {
      lines.push(`Why: ${answers.goalWhy.trim()}`);
    }
  }
  const pain = PAIN_OPTIONS.find((p) => p.id === answers.painId);
  if (pain) {
    lines.unshift(`Starting point: ${pain.label}`);
  }
  return lines;
}
