// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-ZJPK53IJBO
import type {
  A2zCustomSectionDoc,
  A2zProgressSectionDoc,
  A2zSettingsDoc,
} from '@/data/a2z/types';
import type { RoadmapBackupPayload } from '@/lib/backupImport';
import type {
  LeetCodeQuestionDoc,
  ProjectDoc,
  ResourceDoc,
  RoadmapTaskDoc,
  RoadmapWeekDoc,
  StudyLogDoc,
  ThemeMode,
} from '@/types';
import { formatDateKey } from '@/utils/progress';

export interface BackupExportInput {
  startDate: string;
  dailyTargetHours: number;
  theme: ThemeMode;
  weeks: RoadmapWeekDoc[];
  tasks: RoadmapTaskDoc[];
  leetcode: LeetCodeQuestionDoc[];
  projects: ProjectDoc[];
  logs: StudyLogDoc[];
  resources: ResourceDoc[];
  a2zProgress?: Record<string, A2zProgressSectionDoc | undefined>;
  a2zSettings?: A2zSettingsDoc | null;
  a2zCustom?: Record<string, A2zCustomSectionDoc | undefined>;
}

export function buildUserBackupPayload(input: BackupExportInput): RoadmapBackupPayload {
  const cleanA2zProgress: Record<string, A2zProgressSectionDoc> = {};
  if (input.a2zProgress) {
    for (const [secId, secDoc] of Object.entries(input.a2zProgress)) {
      if (secDoc) cleanA2zProgress[secId] = secDoc;
    }
  }
  const cleanA2zCustom: Record<string, A2zCustomSectionDoc> = {};
  if (input.a2zCustom) {
    for (const [secId, secDoc] of Object.entries(input.a2zCustom)) {
      if (secDoc) cleanA2zCustom[secId] = secDoc;
    }
  }
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    profile: {
      startDate: input.startDate,
      dailyTargetHours: input.dailyTargetHours,
      theme: input.theme,
    },
    weeks: input.weeks,
    tasks: input.tasks,
    leetcode: input.leetcode,
    projects: input.projects,
    logs: input.logs,
    resources: input.resources,
    a2zProgress: cleanA2zProgress,
    ...(input.a2zSettings ? { a2zSettings: input.a2zSettings } : {}),
    ...(Object.keys(cleanA2zCustom).length > 0 ? { a2zCustom: cleanA2zCustom } : {}),
  };
}

export function downloadBackupPayload(payload: RoadmapBackupPayload, filename: string): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportUserBackup(
  input: BackupExportInput,
  filename = `ai-roadmap-backup-${formatDateKey(new Date())}.json`
): RoadmapBackupPayload {
  const payload = buildUserBackupPayload(input);
  downloadBackupPayload(payload, filename);
  return payload;
}
