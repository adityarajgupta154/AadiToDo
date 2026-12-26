import { useSearchParams } from 'react-router-dom';
import { AppShell, Breadcrumbs } from '@/components/layout';
import { HandDrawnUnderline } from '@/components/notebook';
import { PracticeFinderContent } from './PracticeFinderContent';

export function PracticePage() {
  const [searchParams] = useSearchParams();
  const topicParam = searchParams.get('topic') ?? undefined;

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: 'Practice Library' }]} />
      <div className="mb-5">
        <h1 className="font-hand text-[34px] font-bold leading-[1.08] text-nb-ink sm:text-[42px]">
          <span className="relative inline-block">
            Practice Library
            <HandDrawnUnderline color="var(--marker-red)" className="mt-0.5" />
          </span>
        </h1>
        <p className="mt-2 text-sm text-nb-ink-2">
          Curated problem sets: Blind 75, NeetCode 150, Striver &amp; more.
        </p>
      </div>
      <PracticeFinderContent initialTopic={topicParam} />
    </AppShell>
  );
}
