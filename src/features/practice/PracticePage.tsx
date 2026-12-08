import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppShell, Breadcrumbs, RibbonBanner } from '@/components/layout';
import { PracticeFinderContent } from './PracticeFinderContent';

export function PracticePage() {
  const [searchParams] = useSearchParams();
  const [topicParam, setTopicParam] = useState(searchParams.get('topic') ?? undefined);

  useEffect(() => {
    const next = searchParams.get('topic') ?? undefined;
    if (next) setTopicParam(next);
  }, [searchParams]);

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: 'Practice Finder' }]} />
      <div className="mb-6">
        <RibbonBanner title="Topic-Based LeetCode Practice Finder" />
      </div>
      <div className="mb-4">
        <h1 className="font-display text-xl font-extrabold text-ink sm:text-2xl">
          DSA Practice Finder
        </h1>
        <p className="text-xs text-ink-muted">
          Browse curated Blind 75, NeetCode 150 &amp; Striver LeetCode questions by topic and log
          them straight to your tracker.
        </p>
      </div>
      <PracticeFinderContent initialTopic={topicParam} />
    </AppShell>
  );
}
