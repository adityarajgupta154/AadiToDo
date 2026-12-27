// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-JFB5MY6ASY
import { Modal } from '@/components/ui';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { PracticeFinderContent } from './PracticeFinderContent';

export function PracticeFinderModal() {
  const open = useRoadmapStore((s) => s.practiceModalOpen);
  const topic = useRoadmapStore((s) => s.practiceModalTopic);
  const close = useRoadmapStore((s) => s.closePracticeFinder);

  return (
    <Modal
      open={open}
      onClose={close}
      size="lg"
      title="LeetCode Practice Finder"
      description="Browse curated Easy, Medium & Hard problems by topic and log straight to your tracker."
    >
      <PracticeFinderContent initialTopic={topic} />
    </Modal>
  );
}
