# Contributing to AI Engineering Roadmap Tracker

This repository is proprietary software owned by **Aditya Raj**. All rights reserved.

External contributions, pull requests, and forks for reuse, modification, rebranding, or redeployment are **not** permitted without prior written permission from Aditya Raj. Viewing the source code for personal evaluation is allowed.

See [LICENSE](LICENSE), [AGENTS.md](AGENTS.md), and https://aadi-to-do.vercel.app/developed for ownership and permission details.

To request permission, reach out via GitHub: `https://github.com/adityarajgupta154`.

---

## Owner Development Reference

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` with your own Firebase Web App config (`VITE_FIREBASE_*`).
3. Run the dev server: `npm run dev`
4. Keep TypeScript strict (`npm run typecheck`), ESLint clean (`npm run lint`), and ownership guards green (`npm run ownership:verify`).
5. Never commit `.env`, `.ownership-secret`, API keys, service accounts, or personal credentials.

See [TESTING.md](TESTING.md) and [MOBILE-TESTING.md](MOBILE-TESTING.md) for testing checklists.
