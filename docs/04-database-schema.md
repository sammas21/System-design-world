# 4. Database Schema

Source of truth: [`prisma/schema.prisma`](../prisma/schema.prisma). SQL: [`prisma/migrations/0001_init/migration.sql`](../prisma/migrations/0001_init/migration.sql). Target: MySQL 8 / MariaDB 10.6+ (Hostinger). Portable to PostgreSQL by changing the datasource provider and driver adapter.

## Entities

| Table | Key | Purpose / notable columns | Indexes |
|---|---|---|---|
| `User` | `id` | `username` (unique), `passwordHash` (scrypt, null for guests), `isGuest`, `level`, `xp`, `coins`, `streak`, `longestStreak`, `lastActiveDay` (player-local date), `timeZone` | `username` |
| `Session` | `id` | `tokenHash` (SHA-256 of the cookie token, unique), `expiresAt`, `lastSeenAt`, `userAgent` | `userId`, `expiresAt` |
| `World` | `id` | `title`, `description`, `sequence` | `sequence` |
| `Chapter` | `id` | `worldId`, `sequence`, `difficulty`, `isPlayable`, `bookReference` | `(worldId, sequence)` |
| `ChapterPrerequisite` | `(chapterId, prerequisiteId)` | normalised prerequisites graph | `prerequisiteId` |
| `Topic` | `id` | `chapterId`, `title`, `description` (unit of mastery) | `chapterId` |
| `Article` | `id` | `topicId`, `content` (JSON sections), `estimatedReadTime`, `references` | `topicId` |
| `Question` | `id` | `topicId`, `round`, `question`, `options` (JSON incl. per-option rationale), `correctAnswer`, `explanation`, `difficulty`, `sourceReferences` | `topicId` |
| `GameSession` | `id` | `userId`, `chapterId`, `gameType`, `score`, `xpEarned`, `correctCount`, `wrongCount`, `completedAt` | `(userId, completedAt)`, `chapterId` |
| `AnswerAttempt` | `id` | `userId`, `questionId`, `gameSessionId?`, **`clientAttemptId`**, `selectedAnswer`, `isCorrect`, `mode`, `xpAwarded`, `answeredOffline`, `attemptedAt` | **unique `(userId, clientAttemptId)`**, `(userId, questionId)`, `(userId, attemptedAt)` |
| `Mastery` | `(userId, topicId)` | `masteryScore` 0–100, `correctCount`, `wrongCount`, `delayedCorrect`, `lastReviewedAt` | `topicId` |
| `ChapterProgress` | `(userId, chapterId)` | `status`, `stars`, `bestScore`, `bestAccuracy`, `completedRounds` JSON, `completedAt` | `chapterId` |
| `Achievement` | `id` | `title`, `description`, `icon`, `rewardXp`, `rewardCoins` | |
| `UserAchievement` | `(userId, achievementId)` | `earnedAt` | |
| `RewardLedger` | `id` | `rewardKey`, `xp`, `coins`, `reason` | **unique `(userId, rewardKey)`** |
| `RevisionItem` | `(userId, questionId)` | `status` (wrong/learning/mastered), Leitner `box`, `dueAt`, `wrongCount`, `correctStreak`, `lastSelected` | `(userId, status, dueAt)` |
| `Bookmark` | `(userId, articleId)` | `createdAt` | |
| `OfflineDownload` | `(userId, chapterId)` | `contentVersion`, `downloadedAt` | |
| `DailyChallenge` | `id` (YYYY-MM-DD) | `questionIds` JSON, `bonusXp` | |
| `UserDailyChallenge` | `(userId, challengeId)` | `correct`, `completedAt` | |
| `AppMeta` | `key` | content version marker for content sync | |

**PendingSync** lives on the device (IndexedDB table `pending`, see `src/client/offline-db.ts`): `clientAttemptId`, `questionId`, `selected`, `mode`, `sessionId`, `answeredAt`, `tries`. Its server counterpart is the unique attempt key.

All user-owned rows cascade on user delete. Content tables are mirrored from `src/content` at boot when the content hash changes, so attempts, mastery and progress have real foreign keys.

## Reward keys
| Reward | Key | Pays |
|---|---|---|
| First correct answer to a question | `q:{id}:first` | once ever |
| Repeat correct (practice) | `q:{id}:practice:{day}` | once per question per day |
| Chapter stars | `chapter:{id}:star:{1..3}` | once per tier |
| Daily challenge | `daily:{YYYY-MM-DD}` | once per day |
| Achievement | `achievement:{id}` | once |

## Validation
Zod schemas at every API boundary (`src/server/schemas.ts`); option IDs constrained to `a–d`; `clientAttemptId` pattern-checked; offline timestamps accepted only within the last 14 days and never in the future.
