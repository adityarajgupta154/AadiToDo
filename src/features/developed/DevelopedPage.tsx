// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-J5D3TJNO3P
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MarkerButton,
  NotebookSectionHeading,
  PaperSurface,
  StickerBadge,
  StickyNote,
} from '@/components/notebook';
import { OWNERSHIP_QUOTES } from '@/data/ownershipQuotes';
import { useMotionLevel } from '@/motion/useMotion';

const GITHUB_PROFILE_URL = 'https://github.com/adityarajgupta154';
const CONTACT_LINK = '';

const TECH_STACK = ['React', 'TypeScript', 'Vite', 'Tailwind', 'Firebase', 'PWA'] as const;

function isConfiguredUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

function pickRandomQuoteIndex(): number {
  const len = OWNERSHIP_QUOTES.length;
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] % len;
  }
  return Math.floor(Math.random() * len);
}

export function DevelopedPage() {
  const [quoteIdx] = useState<number>(() => pickRandomQuoteIndex());
  const motionLevel = useMotionLevel();

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Developed by Aditya Raj | AI Roadmap Tracker';

    let metaDesc = document.querySelector('meta[name="description"]');
    const hadMeta = Boolean(metaDesc);
    const prevDesc = metaDesc?.getAttribute('content') ?? '';
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute(
      'content',
      'AI Engineering Roadmap Tracker was developed by Aditya Raj. All rights reserved. Permission required before reuse, copying, modifying, or deploying.'
    );

    return () => {
      document.title = prevTitle;
      if (metaDesc) {
        if (hadMeta) metaDesc.setAttribute('content', prevDesc);
        else metaDesc.remove();
      }
    };
  }, []);

  const hasGithub = isConfiguredUrl(GITHUB_PROFILE_URL);
  const hasContact = isConfiguredUrl(CONTACT_LINK);
  const showGithubPlaceholder = !hasGithub && GITHUB_PROFILE_URL.trim().length > 0;

  return (
    <div className="min-h-screen min-h-dvh overflow-x-clip bg-nb-desk px-3 py-8 text-nb-ink sm:px-6 sm:py-12">
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <PaperSurface tint="paper" stacked className="p-5 sm:p-8">
          <div className="flex flex-col gap-6">
            <NotebookSectionHeading
              title="Developed by Aditya Raj"
              subtitle="AI Engineering Roadmap Tracker - a personal 24-week learning journal."
              underlineColor="var(--marker-red)"
            />

            <PaperSurface tint="paper-2" className="p-4 sm:p-5">
              <h2 className="font-heading text-base font-bold text-nb-ink">Ownership</h2>
              <p className="mt-1.5 font-mono text-xs font-medium text-nb-ink-2">
                (c) 2026 Aditya Raj. All rights reserved.
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-nb-ink">
                This project is proprietary software. Cloning, forking for reuse, copying,
                modifying, rebranding, or deploying this codebase or any part of it requires prior
                written permission from Aditya Raj. Viewing the project for personal evaluation is
                welcome.
              </p>
            </PaperSurface>

            <section aria-labelledby="permission-heading" className="flex flex-col gap-3">
              <h2 id="permission-heading" className="font-heading text-base font-bold text-nb-ink">
                How to ask permission
              </h2>
              <p className="text-sm leading-relaxed text-nb-ink-2">
                Tell me what you want to build and why.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                {hasGithub ? (
                  <a
                    href={GITHUB_PROFILE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nb-ink focus-visible:ring-offset-2 rounded-[10px]"
                  >
                    <MarkerButton type="button" variant="primary" size="md">
                      Contact on GitHub
                    </MarkerButton>
                  </a>
                ) : (
                  showGithubPlaceholder && (
                    <span className="inline-flex items-center rounded-[10px] border border-dashed border-nb-border bg-nb-paper-2 px-3 py-2 font-mono text-xs text-nb-ink-2">
                      GitHub: {GITHUB_PROFILE_URL}
                    </span>
                  )
                )}

                {hasContact && (
                  <a
                    href={CONTACT_LINK}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nb-ink focus-visible:ring-offset-2 rounded-[10px]"
                  >
                    <MarkerButton type="button" variant="secondary" size="md">
                      Other contact
                    </MarkerButton>
                  </a>
                )}
              </div>
            </section>

            <StickyNote
              tint="sticky"
              tilt={-1}
              tape
              className={`mx-auto w-full max-w-md sm:my-1 ${motionLevel === 'full' ? 'nb-sticky-drop' : ''}`}
              data-testid="ownership-quote-note"
            >
              <p className="text-center font-hand text-xl font-bold leading-snug text-nb-ink sm:text-2xl">
                “{OWNERSHIP_QUOTES[quoteIdx]}”
              </p>
            </StickyNote>

            <section aria-labelledby="tech-heading" className="flex flex-col gap-2.5">
              <h2
                id="tech-heading"
                className="font-mono text-[11px] font-medium uppercase tracking-wider text-nb-ink-2"
              >
                Tech
              </h2>
              <div className="flex flex-wrap gap-2">
                {TECH_STACK.map((tech, idx) => {
                  const tones = ['sky', 'lavender', 'yellow', 'sage', 'rose', 'neutral'] as const;
                  return (
                    <StickerBadge key={tech} tone={tones[idx % tones.length]}>
                      {tech}
                    </StickerBadge>
                  );
                })}
              </div>
            </section>

            <div className="border-t border-nb-line pt-4">
              <Link
                to="/"
                className="inline-flex rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nb-ink focus-visible:ring-offset-2"
              >
                <MarkerButton type="button" variant="secondary" size="md">
                  ← Back to app
                </MarkerButton>
              </Link>
            </div>
          </div>
        </PaperSurface>
      </main>
    </div>
  );
}

export default DevelopedPage;
