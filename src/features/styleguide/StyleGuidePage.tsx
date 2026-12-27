// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-3C5M6LKGYV
import {
  CheckStamp,
  Doodle,
  GraphPaper,
  HandDrawnArrow,
  HandDrawnCircle,
  HandDrawnUnderline,
  InkProgressBar,
  InkRing,
  MarkerButton,
  MascotNote,
  NotebookEmptyState,
  NotebookPage,
  NotebookSectionHeading,
  NotebookSheet,
  NotebookTabs,
  NotebookToast,
  PaperBookmark,
  PaperCard,
  PaperCheckbox,
  PaperChip,
  PaperClip,
  PaperInput,
  PaperRadio,
  PaperSelect,
  PaperSurface,
  PaperTab,
  PaperTable,
  PaperToggle,
  RuledPaper,
  StatTile,
  StickerBadge,
  StickyNote,
  TornLabel,
  WashiTape,
} from '@/components/notebook';
import { Mascot } from '@/components/ui/Mascot';
import { useState } from 'react';

export function StyleGuidePage() {
  const [toggle, setToggle] = useState(true);
  const [checked, setChecked] = useState(true);
  const [radio, setRadio] = useState<'a' | 'b'>('a');
  const [tab, setTab] = useState('m1');
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <div className="notebook-desk-bg min-h-screen p-4 sm:p-8">
      <div className="mx-auto max-w-5xl">
        <NotebookPage>
          <div className="space-y-8 p-6 sm:p-8">
            <NotebookSectionHeading
              title="Notebook Design System"
              subtitle="DEV-only living reference for all DESIGN.md section 6 primitives."
              rightSlot={<TornLabel tint="sticky">D1 Styleguide</TornLabel>}
            />

            {/* StatTiles & StickyNotes */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatTile value="4%" label="Roadmap" tint="rose" />
              <StatTile value="455 XP" label="Total XP" tint="sky" />
              <StatTile value="1h" label="Study Time" tint="yellow" />
            </section>

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <StickyNote tint="sticky" tilt={-1} tape>
                <div className="font-hand text-2xl font-bold">2 Days Streak 🔥</div>
                <p className="text-xs text-nb-ink-2">Tilted sticky note with washi tape</p>
              </StickyNote>
              <PaperCard hero tint="paper-2" className="relative">
                <PaperBookmark label="Current" className="absolute right-4 top-0" />
                <div className="flex items-center gap-2">
                  <Doodle kind="lightbulb" />
                  <span className="font-heading text-base font-bold">Hero PaperCard</span>
                </div>
                <p className="mt-1 text-xs text-nb-ink-2">
                  1.25px ink border, subtle shadow, zero 3D pressable chunkiness.
                </p>
              </PaperCard>
            </section>

            {/* Tabs & Progress */}
            <section className="space-y-3">
              <NotebookTabs>
                <PaperTab active={tab === 'm1'} label="M1" sublabel="Programming" tone="yellow" onClick={() => setTab('m1')} />
                <PaperTab active={tab === 'm2'} label="M2" sublabel="DSA + React" tone="rose" onClick={() => setTab('m2')} />
                <PaperTab active={tab === 'm3'} label="M3" sublabel="AI + ML" tone="sage" onClick={() => setTab('m3')} />
              </NotebookTabs>
              <PaperSurface ruled className="space-y-3">
                <div className="flex items-center gap-4">
                  <InkRing value={68} />
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <CheckStamp checked />
                      <span className="text-sm font-medium">RuledPaper + InkProgressBar</span>
                    </div>
                    <InkProgressBar value={68} />
                  </div>
                </div>
              </PaperSurface>
            </section>

            {/* Buttons, Controls, Badges */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <MarkerButton variant="primary">Primary Red</MarkerButton>
                <MarkerButton variant="secondary">Secondary</MarkerButton>
                <MarkerButton variant="highlighter">Pick for Me</MarkerButton>
                <MarkerButton variant="ghost" onClick={() => setSheetOpen(true)}>
                  Open Sheet
                </MarkerButton>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <PaperChip active>All</PaperChip>
                <PaperChip>Arrays</PaperChip>
                <StickerBadge tone="sage">Easy</StickerBadge>
                <StickerBadge tone="yellow">Medium</StickerBadge>
                <StickerBadge tone="rose">Hard</StickerBadge>
                <StickerBadge tone="lavender">GenAI</StickerBadge>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <PaperInput placeholder="Search anything..." />
                <PaperSelect defaultValue="inter">
                  <option value="inter">Inter (Clean)</option>
                </PaperSelect>
                <div className="flex items-center gap-4">
                  <PaperToggle checked={toggle} onChange={setToggle} label="Toggle" />
                  <PaperCheckbox checked={checked} onChange={setChecked} label="Checked" />
                  <PaperRadio name="r" checked={radio === 'a'} onChange={() => setRadio('a')} label="Opt A" />
                </div>
              </div>
            </section>

            {/* Table & GraphPaper */}
            <PaperTable headers={['#', 'Problem', 'Diff', 'Status']}>
              <tr>
                <td className="px-3 py-2 font-mono text-xs">1</td>
                <td className="px-3 py-2 font-medium">Two Sum</td>
                <td className="px-3 py-2"><StickerBadge tone="sage">Easy</StickerBadge></td>
                <td className="px-3 py-2"><CheckStamp checked /></td>
              </tr>
            </PaperTable>

            <GraphPaper className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <HandDrawnCircle><span className="font-hand text-xl font-bold">GraphPaper</span></HandDrawnCircle>
                <HandDrawnArrow />
                <WashiTape color="sky" />
                <PaperClip />
              </div>
              <NotebookToast message="Saved to notebook!" tone="sage" />
            </GraphPaper>

            <MascotNote
              message="Consistent effort today = dream career tomorrow!"
              mascot={<Mascot mood="happy" size="sm" />}
            />

            <NotebookEmptyState
              title="No entries yet"
              description="Empty state with doodle and handwritten heading."
            />

            <RuledPaper>
              <HandDrawnUnderline />
            </RuledPaper>
          </div>
        </NotebookPage>
      </div>

      <NotebookSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="NotebookSheet">
        <p className="text-sm text-nb-ink-2">Paper modal / bottom sheet primitive.</p>
      </NotebookSheet>
    </div>
  );
}
