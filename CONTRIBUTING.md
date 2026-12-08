# Contributing to AI Engineering Roadmap Tracker

Contributions, bug fixes, and UI/UX improvements are welcome!

## Development Setup

1. Fork and clone the repository:
   ```bash
   git clone https://github.com/adityarajgupta154/AadiToDo.git
   cd AadiToDo
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and fill in your own Firebase Web App config (`VITE_FIREBASE_*`).
4. Run the local dev server:
   ```bash
   npm run dev
   ```

## Code Quality Guidelines

- **TypeScript Strict:** Never add `any` or `@ts-ignore`; run `npm run typecheck`.
- **Lint & React Compiler Rules:** Run `npm run lint` (`0` errors and `0` warnings).
- **Accessibility & Motion:** Ensure tap targets are `>= 44x44px` on mobile, preserve WCAG AA contrast in Light & Dark modes, and honor `prefers-reduced-motion` + the Settings **Reduce Animations** toggle.
- **No Secrets:** Never commit `.env`, API keys, service accounts, or personal credentials.

## Required Checks Before Opening a PR

```bash
npm run check
npm run test:audio
npm run test:import
npm run test:metrics
node --experimental-strip-types --test tests/gamification.test.mjs
```

For layout or UI changes, also run the Playwright responsive suite and review screenshots in `docs/screenshots/`:

```bash
npm run screenshots
```

See [TESTING.md](TESTING.md) and [MOBILE-TESTING.md](MOBILE-TESTING.md) for the full manual and mobile QA checklists.
