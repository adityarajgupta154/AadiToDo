// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-GB7P3WCSUF
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BADGE_CATALOG,
  calculateXpStats,
  evaluateMissingBadges,
} from '../src/utils/gamification.ts';

describe('Task F3 XP levels and sticker achievement catalog', () => {
  it('progresses levels from Rookie through AI Hero deterministically', () => {
    const rookie = calculateXpStats({
      tasksDone: 0,
      dsaSolved: 0,
      currentStreak: 0,
      longestStreak: 0,
      projectsDone: 0,
      weeksDone: 0,
    });
    assert.equal(rookie.level, 1);
    assert.equal(rookie.levelName, 'Rookie');
    assert.equal(rookie.totalXp, 0);

    const coder = calculateXpStats({
      tasksDone: 10,
      dsaSolved: 2,
      currentStreak: 2,
      longestStreak: 2,
      projectsDone: 0,
      weeksDone: 0,
    });
    assert.equal(coder.levelName, 'Coder');
    assert.equal(coder.totalXp, 340);

    const hero = calculateXpStats({
      tasksDone: 60,
      dsaSolved: 50,
      currentStreak: 15,
      longestStreak: 20,
      projectsDone: 3,
      weeksDone: 12,
    });
    assert.equal(hero.levelName, 'AI Hero');
    assert.equal(hero.level, 5);
    assert.equal(hero.totalXp, 4500);
    assert.equal(hero.progressPercent, 50);
    assert.equal(hero.xpToNext, 1000);

    const grandmaster = calculateXpStats({
      tasksDone: 160,
      dsaSolved: 100,
      currentStreak: 30,
      longestStreak: 40,
      projectsDone: 4,
      weeksDone: 16,
    });
    assert.equal(grandmaster.level, 7);
    assert.equal(grandmaster.levelName, 'Grandmaster');
    assert.equal(grandmaster.progressPercent, 100);
    assert.equal(grandmaster.xpToNext, 0);
  });

  it('unlocks qualifying badges without repeating already-earned ids', () => {
    const stats = {
      tasksDone: 12,
      dsaSolved: 30,
      currentStreak: 7,
      longestStreak: 7,
      projectsDone: 1,
      weeksDone: 1,
    };

    const firstPass = evaluateMissingBadges(stats, new Set());
    const ids = new Set(firstPass.map((b) => b.id));
    assert.equal(ids.has('first-tick'), true);
    assert.equal(ids.has('dsa-30'), true);
    assert.equal(ids.has('streak-7'), true);
    assert.equal(ids.has('project-shipped'), true);
    assert.equal(ids.has('dsa-100'), false);

    const secondPass = evaluateMissingBadges(stats, ids);
    assert.equal(secondPass.length, 0);
    assert.ok(BADGE_CATALOG.length >= 8);
  });
});
