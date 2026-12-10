import { test } from "node:test";
import assert from "node:assert/strict";
import { levelFromXp, xpForLevel } from "../src/engines/progression/levels.ts";
import { answerXp, answerRewardKey, starsForAccuracy } from "../src/engines/progression/rewards.ts";
import { nextStreak } from "../src/engines/progression/streak.ts";
import { masteryScore } from "../src/engines/progression/mastery.ts";
import { onCorrect, onWrong, MASTERED_BOX } from "../src/engines/revision/scheduler.ts";

test("levels are monotonic and invert xpForLevel", () => {
  for (let l = 1; l < 50; l++) {
    assert.equal(levelFromXp(xpForLevel(l)), l);
    assert.equal(levelFromXp(xpForLevel(l + 1) - 1), l);
  }
});

test("wrong answers and guessing earn nothing; repeats earn a token amount", () => {
  assert.equal(answerXp({ isCorrect: false, difficulty: 3, mode: "battle", firstCorrectEver: false, previouslyWrong: false }), 0);
  assert.equal(answerXp({ isCorrect: true, difficulty: 1, mode: "battle", firstCorrectEver: true, previouslyWrong: false }), 10);
  assert.equal(answerXp({ isCorrect: true, difficulty: 3, mode: "battle", firstCorrectEver: true, previouslyWrong: false }), 20);
  assert.equal(answerXp({ isCorrect: true, difficulty: 3, mode: "battle", firstCorrectEver: false, previouslyWrong: false }), 2);
  assert.notEqual(answerRewardKey("q1", false, "2026-01-01"), answerRewardKey("q1", false, "2026-01-02"));
  assert.equal(answerRewardKey("q1", true, "2026-01-01"), answerRewardKey("q1", true, "2026-01-02"));
});

test("stars by accuracy", () => {
  assert.deepEqual([95, 75, 55, 40].map(starsForAccuracy), [3, 2, 1, 0]);
});

test("streak continues on consecutive days and resets after a gap", () => {
  assert.equal(nextStreak(null, "2026-03-01", 0), 1);
  assert.equal(nextStreak("2026-03-01", "2026-03-01", 4), 4);
  assert.equal(nextStreak("2026-02-28", "2026-03-01", 4), 5);
  assert.equal(nextStreak("2026-02-26", "2026-03-01", 4), 1);
});

test("one correct answer is never mastery", () => {
  assert.ok(masteryScore({ correct: 1, wrong: 0, delayedCorrect: 0 }) < 20);
  assert.ok(masteryScore({ correct: 8, wrong: 0, delayedCorrect: 2, applicationScore: 1 }) === 100);
});

test("revision: a card is mastered only after spaced, due reviews", () => {
  const t0 = new Date("2026-01-01T00:00:00Z");
  let s = onWrong(null, t0);
  assert.equal(s.status, "wrong");
  // Retrying immediately (not yet due) does not advance the box.
  s = onCorrect(s, new Date(t0.getTime() + 60_000));
  assert.equal(s.box, 0);
  assert.equal(s.status, "learning");
  let now = t0;
  for (let i = 0; i < MASTERED_BOX; i++) {
    now = new Date(s.dueAt.getTime() + 1000);
    s = onCorrect(s, now);
  }
  assert.equal(s.status, "mastered");
  assert.equal(onWrong(s, now).box, 0);
});
