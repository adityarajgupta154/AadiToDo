# Firestore Data Model & Security Rules

All application data lives under a user-scoped root document `users/{uid}` and its subcollections, protected by [firestore.rules](../firestore.rules).

---

## 1. Collection Hierarchy

```text
users/{uid}
├── weeks/{weekId}          (w1 .. w24)
├── tasks/{taskId}          (starter + custom weekly tasks)
├── leetcode/{questionId}   (solved / revisit / stuck DSA logs)
├── projects/{projectId}    (seeded + custom portfolio builds)
├── logs/{dateKey}          (yyyy-MM-dd daily study & planned hours)
├── resources/{resourceId}  (grouped learning links)
├── badges/{badgeId}        (unlocked comic sticker achievements)
├── a2zProgress/{sectionId} (per-section Striver A2Z Sheet item states & notes)
├── a2zCustom/{sectionId}   (per-section user-added DSA problems & custom groups)
├── a2zSettings/main        (A2Z pace target, link overrides, extra links, custom counts & week mapping prefs)
└── meta/{metaId}           (resumable JSON backup import & v2 roadmap migration journals)
```

---

## 2. Collection Schemas

### `users/{uid}`
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `displayName` | `string` | Required, `<= 200` chars |
| `email` | `string` | Required, `<= 320` chars |
| `startDate` | `string` | Required (`yyyy-MM-dd`), `<= 32` chars |
| `dailyTargetHours` | `number` | Required, `0 .. 24` |
| `theme` | `'light' \| 'dark'` | Required |
| `roadmapVersion` | `int` | Optional (`1 .. 100`), tracks migrated seed version |
| `createdAt` | `timestamp \| string` | Optional |
| `lastBriefingDate` | `string` | Optional (`yyyy-MM-dd`), prevents repeat auto-briefing same day |
| `showDailyBriefing` | `boolean` | Optional |
| `notificationSettings` | `map` | Optional (`enabled`, `playSound`, `showReport`, `warnAfterTime`, `volume`, `browserNotify`, `soundMode`, `selectedSoundId`, `snoozeDate`, `snoozedUntil`) |

### `users/{uid}/weeks/{weekId}`
| Field | Type | Constraints |
| --- | --- | --- |
| `index` | `int` | `1 .. 24` |
| `month` | `int` | `1 .. 6` |
| `title` | `string` | `<= 500` chars |
| `theme` | `string` | `<= 500` chars |
| `startDate` | `string` | `yyyy-MM-dd` (`<= 32` chars) |
| `endDate` | `string` | `yyyy-MM-dd` (`<= 32` chars) |
| `status` | `string` | `'Upcoming' \| 'In Progress' \| 'Done' \| 'Late'` |
| `reflection` | `string` | `<= 20000` chars |

### `users/{uid}/tasks/{taskId}`
| Field | Type | Constraints |
| --- | --- | --- |
| `weekId` | `string` | `<= 64` chars |
| `title` | `string` | `<= 500` chars |
| `type` | `string` | `'study' \| 'practice' \| 'build' \| 'revise'` |
| `estMinutes` | `number` | `0 .. 10000` |
| `order` | `number` | `0 .. 10000` |
| `done` | `boolean` | Task completion state |
| `completedAt` | `timestamp \| string \| null` | Optional completion timestamp |
| `notes` | `string` | `<= 20000` chars |
| `timeSpentMin` | `number` | `0 .. 100000` |
| `resourceLink` | `string` | `<= 2000` chars |
| `track` | `string` | Optional (`'java' \| 'dsa' \| 'python' \| 'react' \| 'ml' \| 'ai' \| 'devops' \| 'general'`; legacy `'js'` tolerated during v3 migration) |
| `legacy` | `boolean` | Optional, marks removed v1 tasks kept because they have user progress/notes |
| `isCustom` | `boolean` | Optional, user-created custom task |
| `userEdited` | `boolean` | Optional, user-modified default task |
| `plannedForDate` | `string \| null` | Optional (`yyyy-MM-dd`) for Daily Briefing pins |

### `users/{uid}/leetcode/{questionId}`
| Field | Type | Constraints |
| --- | --- | --- |
| `title` | `string` | `<= 500` chars |
| `link` | `string` | `<= 2000` chars |
| `number` | `number \| null` | Optional (`0 .. 1000000`) |
| `difficulty` | `string` | `'Easy' \| 'Medium' \| 'Hard'` |
| `topicTags` | `list<string>` | `size <= 200` |
| `status` | `string` | `'Solved' \| 'Revisit' \| 'Stuck'` |
| `attempts` | `number` | `0 .. 10000` |
| `timeTakenMin` | `number` | `0 .. 10000` |
| `approachNotes` | `string` | `<= 20000` chars |
| `complexity` | `string` | `<= 500` chars |
| `weekId` | `string` | `<= 64` chars |
| `solvedAt` | `string` | `yyyy-MM-dd` (`<= 32` chars) |
| `createdAt` | `timestamp \| string \| null` | Optional |

### `users/{uid}/projects/{projectId}`
| Field | Type | Constraints |
| --- | --- | --- |
| `name` | `string` | `<= 500` chars |
| `description` | `string` | `<= 5000` chars |
| `techUsed` | `list<string>` | `size <= 200` |
| `githubLink` | `string` | `<= 2000` chars |
| `liveLink` | `string` | `<= 2000` chars |
| `status` | `string` | `'Not Started' \| 'In Progress' \| 'Done'` |
| `milestones` | `list<map>` | `size <= 200` (`{ id, title, done }`) |
| `month` | `int` | `1 .. 6` |

### `users/{uid}/logs/{dateKey}`
| Field | Type | Constraints |
| --- | --- | --- |
| `hoursStudied` | `number` | Optional if `plannedHours` exists (`0 .. 24`) |
| `plannedHours` | `number \| null` | Optional (`0 .. 24`) |
| `focusArea` | `string` | Required (`<= 500` chars) |
| `topicsDone` | `list<string>` | Optional (`size <= 200`) |
| `mood` | `string \| null` | Optional (`<= 200` chars) |
| `note` | `string \| null` | Optional (`<= 20000` chars) |

### `users/{uid}/resources/{resourceId}`
| Field | Type | Constraints |
| --- | --- | --- |
| `category` | `string` | `<= 500` chars |
| `title` | `string` | `<= 500` chars |
| `url` | `string` | `<= 2000` chars |

### `users/{uid}/badges/{badgeId}`
| Field | Type | Constraints |
| --- | --- | --- |
| `badgeId` | `string` | `<= 64` chars |
| `title` | `string` | `<= 120` chars |
| `unlockedAt` | `string` | ISO timestamp (`<= 64` chars) |

### `users/{uid}/a2zProgress/{sectionId}`
| Field | Type | Constraints |
| --- | --- | --- |
| `updatedAt` | `timestamp \| string \| null` | Optional server timestamp |
| `items` | `map<string, map>` | `size <= 100` entries keyed by item ID (`done`, `doneAt?`, `bookmarked?`, `note? <= 2000`, `attempts?`, `loggedQuestionId?`) |

### `users/{uid}/a2zCustom/{sectionId}`
| Field | Type | Constraints |
| --- | --- | --- |
| `updatedAt` | `timestamp \| string \| null` | Optional timestamp |
| `groups` | `map<string, map>` | Optional custom groups inside section (`size <= 30`: `{ id, name, order }`) |
| `items` | `map<string, map>` | `size <= 300` entries keyed by `customId` (`id`, `title <= 200`, `url` `https://` `<= 500` or empty, `platform` enum, `level`: `'Easy' \| 'Medium' \| 'Hard'`, `status`: `'todo' \| 'solved' \| 'revisit' \| 'stuck'`, `done`, `doneAt?`, `solvedOn?`, `attempts 0..1000`, `timeTakenMin 0..1440`, `tags <= 10` each `<= 30`, `approach <= 4000`, `timeComplexity <= 80`, `spaceComplexity <= 80`, `notes <= 2000`, `bookmarked`, `loggedQuestionId?`, `order`) |

### `users/{uid}/a2zSettings/main`
| Field | Type | Constraints |
| --- | --- | --- |
| `startedAt` | `string` | Optional (`<= 64` chars) |
| `paceTargetPerWeek` | `int` | Optional (`1 .. 200`) |
| `linkOverrides` | `map` | Optional HTTPS host-allowlisted overrides (`leetcode`, `tuf`) |
| `extraLinks` | `map<string, list<map>>` | Optional alternative solution links per official item (max `5` `https://` links per item) |
| `customCounts` | `map<string, map>` | Optional per-section aggregate counters (`{ total, solved, todo }`) so initial `/roadmap/a2z` render avoids extra reads |
| `includeExtrasInProgress` | `boolean` | Optional (default `false`; keeps official `474` separate as `+X extra`) |
| `defaultCustomPlatform` | `string` | Optional platform ID preset for new custom problems |
| `defaultCustomDifficulty` | `string` | Optional (`'Easy' \| 'Medium' \| 'Hard'`) preset |
| `rememberLastTopic` | `boolean` | Optional (default `true`) |
| `lastCustomSectionId` | `string` | Optional (`<= 80` chars) |
| `lastCustomGroupId` | `string` | Optional (`<= 120` chars) |
| `collapsedGroups` | `list<string>` | Optional (`size <= 120`) |
| `lastOpenedItemId` | `string` | Optional (`<= 160` chars) |
| `autoLogMode` | `string` | Optional (`'ask' \| 'always' \| 'never'`) |
| `syncFromTracker` | `boolean` | Optional reverse-sync switch |
| `weekMapOverrides` | `map<string, list<string>>` | Optional custom A2Z group IDs per week (`size <= 24`, max `30` groups/week) |

### `users/{uid}/meta/{metaId}`
| Field | Type | Constraints |
| --- | --- | --- |
| `status` | `string` | `'in_progress' \| 'completed' \| 'failed'` |
| `totalDocs`, `writtenDocs`, `deletedDocs` | `int` | `0 .. 20000` |
| `backupVersion` | `int` | `1 .. 100` |
| `exportedAt`, `startedAt`, `updatedAt`, `errorMessage` | `string \| timestamp \| null` | Tracks resumable JSON backup imports |

---

## 3. Indexes & Security Enforcement

- **Composite Index ([firestore.indexes.json](../firestore.indexes.json)):** `leetcode` collection group indexed on `weekId ASC, solvedAt DESC`.
- **Rules Verification:** [firestore.rules.test.mjs](../tests/firestore.rules.test.mjs) tests unauthenticated denial, cross-user denial, non-owner denial, and field validation via Firebase Emulator (`npm run test:rules`).
