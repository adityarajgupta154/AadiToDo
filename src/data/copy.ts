// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-SOWLDTUYIE
/**
 * Centralized friendly Hinglish + crystal-clear English micro-copy constants.
 * Keeps UI playful while preserving unmistakable action labels and error recovery guidance.
 */

export const HERO_GREETINGS = {
  morning: 'Subah ho gayi hero! Chalo aaj ka mission crack karte hain.',
  afternoon: 'Solid momentum! Afternoon session mein focus lock rakho.',
  evening: 'Shaam ki power sprint! Aaj ka target khatam karke streak bachao.',
  night: 'Late-night coder mode ON! Ek chhota step bhi count hota hai.',
  briefingSub: 'Chalo aage badhte hain — pick 1-3 focused tasks and crush them!',
};

export const TOAST_COPY = {
  taskDone: 'Shabash! Task ho gaya 🎉',
  taskUndone: 'Task unchecked — wapas queue mein daal diya.',
  logSaved: 'Mast! Aaj ke study hours save ho gaye 🔥',
  dsaAdded: 'Shabash! Naya DSA question log ho gaya 💪',
  dsaSolved: 'Boom! Ek aur DSA problem solved ✅',
  weekComplete: 'Week Warrior! Poora week crush kar diya 🏆',
  badgeUnlocked: (title: string) => `Badge Unlocked: ${title}! Ekdum hero move! 🏅`,
  focusStarted: 'Focus timer chalu! Ab bina distraction ke phod do ⏱️',
  focusStopped: 'Session done! Badhiya focus raha 👌',
  pinToday: 'Task aaj ke Daily Briefing mein pin ho gaya 📌',
  unpinToday: 'Task aaj ke Daily Briefing se unpin ho gaya.',
  settingsSaved: 'Settings updated! Sab set hai ⚙️',
  copied: 'Clipboard pe copy ho gaya!',
};

export const EMPTY_STATE_COPY = {
  search: {
    title: 'Arre bhai, kuch nahi mila!',
    description: 'Try changing your filter keywords or clear the search box to see everything again.',
  },
  dsa: {
    title: 'Abhi zero DSA logs hain — chalo pehla question solve karein!',
    description: 'Log your first LeetCode or NeetCode problem to start building interview muscle.',
  },
  projects: {
    title: 'Koi project match nahi hua!',
    description: 'Clear filters or add a brand-new portfolio build with custom milestones.',
  },
  logs: {
    title: 'Abhi tak koi study log nahi hai!',
    description: 'Log today’s study hours (chahe 30 min hi sahi!) to light up your consistency heatmap.',
  },
  resources: {
    title: 'Arre bhai, is category mein koi resource nahi hai!',
    description: 'Pick another category or save your favorite tutorial link right here.',
  },
  practice: {
    title: 'Arre bhai, is topic pe koi matching question nahi mila!',
    description: 'Try selecting "All" difficulties or switching the topic tag above.',
  },
  weekTasks: {
    title: 'Is week mein abhi koi task nahi hai!',
    description: 'Add a study, practice, build, or revise task below to kick off this week.',
  },
};

export const ERROR_COPY = {
  invalidHours: 'Arre! Enter valid hours between 0.5 and 24.',
  invalidEmail: 'Sahi email format daalo (e.g. hero@example.com).',
  genericSave: 'Oops, save nahi ho paaya — internet check karke dubara try karo.',
  networkOffline: 'Abhi offline ho! Cached data dikh raha hai — net aate hi sync ho jayega.',
  notFoundTitle: 'Arre bhai, galat rasta aa gaye!',
  notFoundSubtitle:
    'Yeh mission sector map mein exist nahi karta. Chalo wapas dashboard chalte hain!',
};

export const STREAK_COPY = {
  safe: 'Ekdum safe! Aaj ki streak lock ho chuki hai — keep rolling 🌟',
  atRisk: 'Alert! Aaj ka study goal pending hai — ek quick session kar lo warna streak toot sakti hai!',
  broken: 'Koi baat nahi, restart karte hain! Aaj 1 task ya study log daal ke naya streak shuru karo 💪',
  none: 'Pehli streak shuru karne ka perfect time! Aaj ka first study log add karo 🚀',
};
