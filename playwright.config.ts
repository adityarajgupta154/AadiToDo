// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-JEB5Q4X4HD
import fs from 'node:fs';
import { defineConfig } from '@playwright/test';

function findLocalBrowser(): string | undefined {
  const candidates = [
    process.env.PW_CHROMIUM_PATH,
    'C:\\Users\\adity\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe',
    'C:\\Users\\adity\\AppData\\Local\\ms-playwright\\chromium-1248\\chrome-win64\\chrome.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean) as string[];
  return candidates.find((p) => fs.existsSync(p));
}

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4179',
    trace: 'off',
    launchOptions: {
      executablePath: findLocalBrowser(),
    },
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4179 --strictPort',
    url: 'http://127.0.0.1:4179',
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
