export type A2zItemKind = 'problem' | 'theory' | 'contest';

export type A2zDifficultyLevel = 'Basic' | 'Core' | 'Pro';

export type A2zLeetCodeLinkStatus = 'verified' | 'search' | 'unverified';

export type A2zTufLinkStatus = 'verified' | 'sheet-fallback' | 'unverified';

export type A2zOtherPlatform = 'gfg' | 'codingninjas' | 'none';

export interface A2zLeetCodeLink {
  slug?: string;
  status: A2zLeetCodeLinkStatus;
  verifiedTitle?: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  isPaidOnly?: boolean;
  note?: string;
}

export interface A2zTufLink {
  slug?: string;
  url: string;
  searchUrl?: string;
  status: A2zTufLinkStatus;
}

export interface A2zItemLinks {
  leetcode?: A2zLeetCodeLink;
  tuf?: A2zTufLink;
  otherPlatform?: A2zOtherPlatform;
}

export interface A2zItem {
  id: string;
  title: string;
  kind: A2zItemKind;
  level?: A2zDifficultyLevel;
  orderIndex: number;
  sectionId: string;
  groupId?: string;
  /** Populated only when kind === 'contest' */
  contestProblemsCount?: number;
  /** Populated only when kind === 'contest' */
  contestDuration?: string;
  links?: A2zItemLinks;
}

export interface A2zGroup {
  id: string;
  slug: string;
  title: string;
  declaredCount: number;
  missingItems?: number;
  items: A2zItem[];
}

export interface A2zSection {
  id: string;
  slug: string;
  title: string;
  declaredCount: number;
  orderIndex: number;
  groups: A2zGroup[];
  /** Used only if a section contains items directly outside any group */
  directItems?: A2zItem[];
  contest?: A2zItem;
}

export interface A2zReconciliationRow {
  scope: 'section' | 'group';
  sectionTitle: string;
  groupTitle?: string;
  declaredCount: number;
  parsedCount: number;
  status: 'OK' | 'MISMATCH';
  missingItems?: number;
}

export interface A2zSheetSummary {
  sheetVersion: number;
  attribution: string;
  sourceFile: string;
  totalSections: number;
  totalGroups: number;
  totalProblems: number;
  totalTheory: number;
  totalContests: number;
  totalMissingPlaceholders: number;
  totalDeclared: number;
  totalParsedCounted: number;
}

export interface A2zSheet {
  sheetVersion: number;
  attribution: string;
  sections: A2zSection[];
  reconciliation: A2zReconciliationRow[];
  summary: A2zSheetSummary;
}

export interface A2zProgressItemEntry {
  done: boolean;
  doneAt?: unknown;
  bookmarked?: boolean;
  note?: string;
  attempts?: number;
  loggedQuestionId?: string;
}

export interface A2zProgressSectionDoc {
  updatedAt?: unknown;
  items: Record<string, A2zProgressItemEntry>;
}

export interface A2zLinkOverride {
  leetcode?: string;
  tuf?: string;
}

export type A2zAutoLogMode = 'ask' | 'always' | 'never';

export interface A2zSettingsDoc {
  startedAt?: string;
  paceTargetPerWeek?: number;
  linkOverrides?: Record<string, A2zLinkOverride>;
  collapsedGroups?: string[];
  lastOpenedItemId?: string;
  autoLogMode?: A2zAutoLogMode;
  syncFromTracker?: boolean;
  weekMapOverrides?: Record<string, string[]>;
}
