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
}

export function buildUserBackupPayload(input: BackupExportInput): RoadmapBackupPayload {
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
