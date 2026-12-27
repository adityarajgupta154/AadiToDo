// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-MOB7CXPXLE
import type { TaskTrack, TaskType } from '@/types';

export interface DailyTimetableConfig {
  day: string;
  shortDay: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  focus: string;
  hours: number;
  keywords: string[];
  preferredTypes: TaskType[];
  preferredTracks: TaskTrack[];
}

export const DAILY_TIMETABLE: DailyTimetableConfig[] = [
  {
    day: 'Monday',
    shortDay: 'Mon',
    focus: 'Java + DSA',
    hours: 3.5,
    keywords: ['java', 'dsa', 'array', 'string', 'oop', 'variables', 'loops'],
    preferredTypes: ['study', 'practice'],
    preferredTracks: ['java', 'dsa'],
  },
  {
    day: 'Tuesday',
    shortDay: 'Tue',
    focus: 'DSA + Python',
    hours: 3.5,
    keywords: ['dsa', 'python', 'leetcode', 'linked list', 'binary search', 'tree', 'dp', 'graph', 'numpy', 'pandas'],
    preferredTypes: ['practice', 'study'],
    preferredTracks: ['dsa', 'python'],
  },
  {
    day: 'Wednesday',
    shortDay: 'Wed',
    focus: 'React / Projects',
    hours: 3.5,
    keywords: ['react', 'project', 'build', 'fastapi', 'ui', 'rag', 'agent', 'docker', 'deploy'],
    preferredTypes: ['build', 'study'],
    preferredTracks: ['react'],
  },
  {
    day: 'Thursday',
    shortDay: 'Thu',
    focus: 'DSA + ML',
    hours: 3.5,
    keywords: ['dsa', 'ml', 'numpy', 'pandas', 'regression', 'classification', 'forest', 'knn', 'stats', 'leetcode'],
    preferredTypes: ['study', 'practice'],
    preferredTracks: ['dsa', 'ml'],
  },
  {
    day: 'Friday',
    shortDay: 'Fri',
    focus: 'AI / LLM + Dev',
    hours: 3.5,
    keywords: ['llm', 'transformer', 'embedding', 'vector', 'rag', 'prompt', 'agent', 'workflow', 'fastapi', 'docker', 'react'],
    preferredTypes: ['study', 'build'],
    preferredTracks: ['ai', 'devops'],
  },
  {
    day: 'Saturday',
    shortDay: 'Sat',
    focus: 'Practice + Project',
    hours: 3.5,
    keywords: ['build', 'project', 'program', 'solve', 'practice', 'deploy', 'portfolio', 'implement'],
    preferredTypes: ['build', 'practice'],
    preferredTracks: ['react', 'ml', 'ai', 'java'],
  },
  {
    day: 'Sunday',
    shortDay: 'Sun',
    focus: 'Revision + Mock Test',
    hours: 3,
    keywords: ['sunday', 'revision', 'mock', 'revisit', 'review', 'reflect', 'refactor'],
    preferredTypes: ['revise'],
    preferredTracks: ['general', 'dsa', 'java'],
  },
];

export const WEEK_DSA_TOPICS: Record<string, string> = {
  w1: 'Loops & Math Basics',
  w2: 'Arrays',
  w3: 'Strings',
  w4: 'Arrays & Strings (Big-O)',
  w5: 'Linked List',
  w6: 'Stack & Queue',
  w7: 'Binary Search',
  w8: 'Tree & BST',
  w9: 'Recursion & Backtracking',
  w10: 'Hash Map & Sliding Window',
  w11: 'Heap & Two Pointers',
  w12: 'Graph (BFS / DFS)',
  w13: '1D Dynamic Programming',
  w14: '2D DP & Greedy',
  w15: 'Graphs & Shortest Path',
  w16: 'Mixed Medium DSA',
  w17: 'Trees, Graphs & DP',
  w18: 'Trie & Sliding Window',
  w19: 'Graph & DP',
  w20: 'Timed Medium Interview Sets',
  w21: 'Company Medium / Hard',
  w22: 'Blind-75 Mixed',
  w23: 'Optimal Interview Practice',
  w24: 'Revisit Queue & Top Patterns',
};

export const HINGLISH_MOTIVATIONAL_LINES: string[] = [
  'Aaj ka 3.5 ghanta kal ke high-package offer ki neev hai — shuru karo!',
  'Consistency talent ko harati hai, bas aaj ka ek task tick kar do.',
  'Chhote steps roz lo — 24 weeks baad khud ko pehchan nahi paoge.',
  'Video dekhne se zyada code likho; aaj haath chalne chahiye, sirf aankhein nahi.',
  'Ek LeetCode question aaj solve hua = kal interview me ek dar kam hua.',
  'Mood ka wait mat karo, timer chalao aur 15 minute me flow khud aa jayega.',
  'Aaj mushkil lag raha hai? Matlab dimaag sach me grow kar raha hai!',
  'Sirf padhna nahi, real projects banana hi tumhe baaki bheed se alag karega.',
  'Aaj ka goal chhota rakho par non-negotiable rakho.',
  'Kal ke regret se aaj ki thodi si mehnat lakh guna behtar hai.',
  'DSA logic sharp aur AI projects live — yahi winning combo hai.',
  'Break le lo par streak mat todna; ek chhota revisit bhi streak bachata hai.',
  'Perfection baad me, pehle working code likho aur push karo.',
  'Har bug ek free teacher hai — ghabrao mat, debug karo!',
  'AI se seekho, samjho, par copy-paste bilkul mat karna.',
  'Aaj ke focus se hi kal ka confidence banta hai — lage raho!',
  'Jo topic tough lage, usse aaj 45 minute do — wahi tumhara edge banega.',
  'Bina revision ke padha hua bhool jata hai; purane notes ko bhi 20 min do.',
  'Aaj kaek commit tumhari GitHub aur portfolio story ko strong banayega.',
  'Speed se zyada direction zaroori hai — bas roadmap ke saath chalo.',
  'Ek din me sab nahi hoga, par ek din zaroor hoga — aaj ka hissa nibhao.',
  'Focus deep rakho: phone silent par aur sirf ek tab open.',
  'Jab sab thak kar ruk jaate hain, wahi se top product companies ka safar shuru hota hai.',
  'Aaj ek concept clear kar lo jaise kal kisi ko explain karna ho.',
  'Hard questions se mat daro — stuck hona bhi learning ka hissa hai.',
  'Aaj ki practice kal ke mock test me speed ban kar niklegi.',
  'Apne future self ko aaj ek ticked checklist gift karo.',
  'Thoda slow chalna chalega, par rukna bilkul nahi hai.',
  'Har hafta ek milestone — dekhte hi dekhte 6 months complete ho jayenge.',
  'Consistent effort today = A Dream Career Tomorrow. Chalo phodte hain!',
];
