import { test } from "node:test";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Chess } from "chess.js";
import { LESSONS, MODULES } from "../dist/curriculum.js";
import {
  complete,
  dateKey,
  initialState,
  streak,
  validateState,
  DAY,
} from "../dist/core.js";
const data = JSON.parse(
  await readFile(new URL("../dist/openings.json", import.meta.url), "utf8"),
);
test("all 42 curated lessons and 322 reference lines contain legal moves", () => {
  assert.equal(LESSONS.length, 42);
  assert.equal(data.openings.length, 322);
  assert.equal(data.openings.filter((l) => l.course === "french").length, 212);
  assert.equal(data.openings.filter((l) => l.course === "caro").length, 110);
  const ids = new Set();
  for (const item of [...LESSONS, ...data.openings]) {
    assert.ok(!ids.has(item.id), "duplicate ID " + item.id);
    ids.add(item.id);
    const game = new Chess();
    assert.doesNotThrow(() => game.loadPgn(item.pgn), item.id + " " + item.pgn);
    const history = game.history();
    assert.ok(history.length >= 2);
    assert.equal(history[0], "e4");
    assert.equal(history[1], item.course === "french" ? "e6" : "c6");
    if (item.moves) assert.deepEqual(history, item.moves);
    if (item.quiz) {
      assert.ok(
        item.quiz.answer >= 0 && item.quiz.answer < item.quiz.options.length,
      );
      assert.ok(MODULES[item.course].some((m) => m[0] === item.module));
    }
  }
});
test("every chapter has guided lessons", () => {
  for (const [course, mods] of Object.entries(MODULES))
    for (const m of mods)
      assert.ok(LESSONS.some((l) => l.course === course && l.module === m[0]));
});
test("each side and both sides can reach the same final position", () => {
  for (const item of [...LESSONS, ...data.openings])
    for (const side of ["b", "w", "both"]) {
      const source = new Chess();
      source.loadPgn(item.pgn);
      const expected = source.history({ verbose: true }),
        game = new Chess();
      let trained = 0;
      for (const move of expected) {
        if (side === "both" || game.turn() === side) {
          const actual = game.move({
            from: move.from,
            to: move.to,
            promotion: move.promotion,
          });
          assert.equal(actual.san, move.san);
          trained++;
        } else game.move(move.san);
      }
      assert.ok(trained > 0);
      assert.equal(game.fen(), source.fen());
    }
});
test("wrong legal move can be undone without changing the position", () => {
  const c = new Chess();
  c.move("e4");
  const fen = c.fen();
  c.move("e5");
  c.undo();
  assert.equal(c.fen(), fen);
  assert.throws(() => c.move({ from: "e7", to: "e4" }));
});
test("spaced repetition rewards first completion and extends clean intervals", () => {
  const s = initialState(),
    now = new Date(2026, 11, 1, 12),
    first = complete(s, "f-start", { correct: 3 }, now);
  assert.equal(first.xp, 40);
  assert.equal(first.accuracy, 100);
  assert.equal(s.records["f-start"].due, now.getTime() + DAY);
  complete(s, "f-start", { correct: 3 }, new Date(now.getTime() + DAY));
  assert.equal(s.records["f-start"].interval, 3);
  assert.equal(s.xp, 65);
  complete(
    s,
    "f-start",
    { correct: 3, errors: 1 },
    new Date(now.getTime() + 2 * DAY),
  );
  assert.equal(s.records["f-start"].interval, 1);
  assert.equal(s.records["f-start"].accuracy, 75);
  assert.equal(s.mistakes["f-start"], 1);
  complete(s, "f-start", { correct: 3 });
  assert.equal(s.mistakes["f-start"], undefined);
});
test("hints prevent clean bonuses and schedule an early review", () => {
  const s = initialState();
  const r = complete(s, "c-start", { correct: 2, hints: 1 });
  assert.equal(r.clean, false);
  assert.equal(r.xp, 30);
  assert.equal(s.records["c-start"].interval, 1);
  assert.equal(s.mistakes["c-start"], 1);
});
test("streak handles today, yesterday, year boundaries and gaps", () => {
  const s = initialState();
  s.days = { "2026-12-30": 40, "2026-12-31": 40 };
  assert.equal(streak(s, new Date(2027, 0, 1, 12)), 2);
  assert.equal(streak(s, new Date(2027, 0, 2, 12)), 0);
  s.days["2027-01-01"] = 40;
  assert.equal(streak(s, new Date(2027, 0, 1, 12)), 3);
  assert.equal(dateKey(new Date(2027, 0, 1, 0, 1)), "2027-01-01");
});
test("progress export/import round trip validates untrusted fields", () => {
  const s = initialState();
  complete(s, "f-start", { correct: 3 });
  s.favorites = ["o-abc123"];
  assert.deepEqual(validateState(JSON.parse(JSON.stringify(s))), s);
  assert.equal(validateState(null), null);
  assert.equal(validateState({ version: 2 }), null);
  const restored = validateState({
    ...s,
    course: "<script>",
    side: "invalid",
    xp: -3,
    records: {
      bad: { count: 1, due: 3, accuracy: 500 },
      "<img>": { count: 1, due: 3, accuracy: 2 },
    },
  });
  assert.equal(restored.xp, 0);
  assert.equal(restored.course, "french");
  assert.equal(restored.records.bad.accuracy, 100);
  assert.ok(!restored.records["<img>"]);
});
test("offline manifest references real files", async () => {
  const sw = await readFile(new URL("../dist/sw.js", import.meta.url), "utf8");
  const assets = runInNewContext(sw + "\nASSETS;", { self: { addEventListener() {} } });
  for (const file of assets) {
    if (file === "./") continue;
    await assert.doesNotReject(
      readFile(new URL("../dist/" + file, import.meta.url)),
    );
  }
});
