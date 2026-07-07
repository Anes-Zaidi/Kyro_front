export const TOUR_DEMO_GOAL_TITLE = "[Tour demo] Get life admin under control";

export const TOUR_UNLOAD_TYPING_TEXT = `Okay brain dump time I guess… I keep forgetting to call the dentist and my mom's birthday is next Sunday and I need a gift idea. Also I had this random thought about an app that splits chores with roommates fairly?? And I really want to learn basic cooking so I stop ordering takeout every night. Oh and I made it to the gym once this week which felt huge.`;

export const TOUR_FOLLOW_UP_TITLE = "Call dentist about cleaning";

export const TOUR_ITEM_FOLLOW_UP = {
  prompt: "When do you want to tackle this?",
  options: [
    { id: "today", label: "Today" },
    { id: "this_week", label: "This week" },
    { id: "no_deadline", label: "No deadline" },
  ],
} as const;

export const TOUR_GOAL_INTAKE = {
  intro: "A couple quick questions so Kyro can break this goal into steps that fit your life.",
  questions: [
    {
      id: "tour-pace",
      question: "How much time can you realistically spend on this each week?",
      options: [
        { id: "light", label: "~2h/week" },
        { id: "steady", label: "~5h/week" },
        { id: "intense", label: "~10h+/week" },
      ],
      allow_free_text: false,
    },
    {
      id: "tour-blocker",
      question: "What usually gets in the way?",
      options: [
        { id: "time", label: "Not enough time" },
        { id: "energy", label: "Low energy after work" },
        { id: "overwhelm", label: "Feels overwhelming" },
      ],
      allow_free_text: true,
    },
  ],
} as const;

export const TOUR_GOAL_FOLLOW_UP_ANSWERS = [
  { question_id: "tour-pace", selected_option_id: "steady", free_text: null },
  {
    question_id: "tour-blocker",
    selected_option_id: "energy",
    free_text: "Evenings are rough — mornings work better.",
  },
];
