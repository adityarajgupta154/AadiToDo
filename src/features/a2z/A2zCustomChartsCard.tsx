// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-IDLIJSJOVG
import { useEffect, useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { subDays } from 'date-fns';
import { CHART_TOOLTIP_STYLE, ChartCard } from '@/components/charts';
import { A2Z_PLATFORM_BY_ID, type A2zPlatformId } from '@/data/a2z/platforms';
import { A2Z_SHEET } from '@/data/a2z/sheet';
import type { A2zProgressSectionDoc } from '@/data/a2z/types';
import { toDateFromDoneAt } from '@/data/a2z/selectors';
import { useAuth } from '@/features/auth/useAuth';
import { useIsMobile } from '@/hooks/useResponsive';
import { formatYmd } from '@/utils/dateYmd';
import { loadAllCustomSectionsOnce, useA2zCustomStore } from './a2zCustomStore';

export function A2zCustomChartsCard({
  progressBySection,
}: {
  progressBySection: Record<string, A2zProgressSectionDoc | undefined>;
}) {
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const customBySection = useA2zCustomStore((s) => s.customBySection);

  useEffect(() => {
    void loadAllCustomSectionsOnce(user?.uid);
  }, [user?.uid]);

  const byPlatformData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const sec of Object.values(customBySection)) {
      for (const item of Object.values(sec?.items ?? {})) {
        if (!item) continue;
        const p = item.platform || 'other';
        counts.set(p, (counts.get(p) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([id, count]) => {
        const meta = A2Z_PLATFORM_BY_ID[id as A2zPlatformId] ?? A2Z_PLATFORM_BY_ID.other;
        return { name: meta.shortLabel, fullName: meta.label, count, color: meta.accentHex };
      })
      .sort((a, b) => b.count - a.count);
  }, [customBySection]);

  const weeklyCompareData = useMemo(() => {
    const now = new Date();
    const buckets: Array<{ label: string; startMs: number; endMs: number; official: number; custom: number }> = [];
    for (let w = 5; w >= 0; w -= 1) {
      const end = subDays(now, w * 7);
      const start = subDays(end, 6);
      buckets.push({
        label: formatYmd(start).slice(5),
        startMs: new Date(formatYmd(start) + 'T00:00:00').getTime(),
        endMs: new Date(formatYmd(end) + 'T23:59:59').getTime(),
        official: 0,
        custom: 0,
      });
    }
    for (const sec of Object.values(progressBySection)) {
      for (const entry of Object.values(sec?.items ?? {})) {
        if (!entry?.done) continue;
        const dt = toDateFromDoneAt(entry.doneAt);
        if (!dt) continue;
        const ms = dt.getTime();
        const b = buckets.find((bk) => ms >= bk.startMs && ms <= bk.endMs);
        if (b) b.official += 1;
      }
    }
    for (const sec of Object.values(customBySection)) {
      for (const item of Object.values(sec?.items ?? {})) {
        if (!item?.done) continue;
        const dt = item.solvedOn ? new Date(`${item.solvedOn}T12:00:00`) : toDateFromDoneAt(item.doneAt);
        if (!dt || Number.isNaN(dt.getTime())) continue;
        const ms = dt.getTime();
        const b = buckets.find((bk) => ms >= bk.startMs && ms <= bk.endMs);
        if (b) b.custom += 1;
      }
    }
    return buckets.map(({ label, official, custom }) => ({ label, official, custom }));
  }, [customBySection, progressBySection]);

  const byTopicData = useMemo(() => {
    return A2Z_SHEET.sections
      .map((sec) => {
        const officialDone = Object.values(progressBySection[sec.id]?.items ?? {}).filter((e) => e?.done).length;
        const customDone = Object.values(customBySection[sec.id]?.items ?? {}).filter((e) => e?.done).length;
        return {
          topic: sec.title.length > 14 ? `${sec.title.slice(0, 12)}…` : sec.title,
          official: officialDone,
          custom: customDone,
          total: officialDone + customDone,
        };
      })
      .filter((row) => row.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);
  }, [customBySection, progressBySection]);

  if (byPlatformData.length === 0 && byTopicData.length === 0) return null;

  return (
    <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2" data-testid="analytics-a2z-custom-charts">
      <ChartCard
        title="Custom Problems by Platform"
        subtitle="Distribution of your added problems across GFG, LeetCode, Codeforces, etc."
        empty={byPlatformData.length === 0}
        emptyTitle="No custom problems yet"
        emptyMessage="Add problems from GFG, Codeforces, or other sites in /roadmap/a2z."
      >
        <div className="h-[220px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={byPlatformData} margin={{ top: 8, right: 8, left: isMobile ? 0 : -16, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3E5E7" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#1F2430', fontWeight: 700 }} />
              <YAxis allowDecimals={false} hide={isMobile} />
              <Tooltip
                contentStyle={CHART_TOOLTIP_STYLE}
                formatter={(v: number, _n, item) => [v, item.payload.fullName]}
              />
              <Bar dataKey="count" radius={[8, 8, 2, 2]} maxBarSize={42}>
                {byPlatformData.map((row) => (
                  <Cell key={row.name} fill={row.color} stroke="#1F2430" strokeWidth={1.2} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard
        title="Custom vs Official Solved / Week"
        subtitle="Last 6 weeks across Striver A2Z sheet & your own additions"
        empty={weeklyCompareData.every((w) => w.official === 0 && w.custom === 0)}
        emptyTitle="No recent solves"
        emptyMessage="Tick an A2Z problem or add a solved custom problem to populate this chart."
      >
        <div className="h-[220px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={weeklyCompareData} margin={{ top: 8, right: 8, left: isMobile ? 0 : -16, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3E5E7" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#1F2430' }} />
              <YAxis allowDecimals={false} hide={isMobile} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="official" name="Official A2Z" stackId="a" fill="#D7263D" radius={[0, 0, 0, 0]} />
              <Bar dataKey="custom" name="My Extra" stackId="a" fill="#7C3AED" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {byTopicData.length > 0 && (
        <ChartCard
          title="Solved Problems by Topic (Official + Mine)"
          subtitle="Top A2Z sections combining official and custom solves"
          className="lg:col-span-2"
        >
          <div className="h-[220px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={byTopicData} margin={{ top: 8, right: 8, left: isMobile ? 0 : -16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3E5E7" />
                <XAxis dataKey="topic" tick={{ fontSize: isMobile ? 10 : 11, fill: '#1F2430' }} />
                <YAxis allowDecimals={false} hide={isMobile} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="official" name="Official" stackId="t" fill="#0EA5C6" />
                <Bar dataKey="custom" name="Mine" stackId="t" fill="#9333EA" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      )}
    </div>
  );
}
