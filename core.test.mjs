import test from "node:test";
import assert from "node:assert/strict";
import { Round, PeakGate } from "./core.mjs";

function impacts(times, round = new Round(60)) {
  for (const t of times) round.impact(t);
  return round;
}

test("uneven unrelated transients do not start a round; first real beat starts it", () => {
  const round = impacts([0, 0.32, 1.50]);
  assert.equal(round.started, null);
  impacts([3.4, 3.89, 4.41], round);
  assert.equal(round.started, 3.4);
  assert.equal(round.count, 3);
});

test("paired rope/foot transients across the 160 ms gate count once per jump", () => {
  const round = new Round(Infinity), gate = new PeakGate();
  for (let i = 0; i < 20; i++) {
    for (const dt of [0, [0.18, 0.21, 0.24][i % 3]]) {
      const t = i * 0.54 + dt;
      gate.ingest(t - 0.03, -70, -6);
      if (gate.ingest(t, -3, -6)) round.impact(t);
    }
  }
  assert.equal(round.started, 0);
  assert.equal(round.count, 20);
});

test("after lock-on early off-beat taps do not shift the rhythm", () => {
  const round = impacts([0, 0.65, 1.30, 1.60, 1.95, 2.23, 2.60, 2.94, 3.25]);
  assert.equal(round.count, 6);
});

test("a lone noise in a pause never counts; resumes with no added gap beats", () => {
  const round = impacts([0, 0.5, 1, 1.5, 3.5]);
  assert.equal(round.count, 4);
  assert.equal(round.remaining(4), 56);
  impacts([7, 7.46, 7.94, 8.48], round);
  assert.equal(round.started, 0);
  assert.equal(round.count, 8);
});

test("a missed beat is not invented, and the next actual impacts are recovered", () => {
  const round = impacts([0, 0.5, 1, 2, 2.5, 3]);
  assert.equal(round.count, 6);
});

test("slow and fast sequences, jitter and a change of pace", () => {
  for (const gap of [0.30, 0.48, 0.82, 1.21]) {
    const beats = Array.from({length: 20}, (_, i) => i * gap + (i % 3) * 0.013);
    assert.equal(impacts(beats).count, 20, `gap ${gap}s`);
  }
  assert.equal(impacts([0, .54, 1.04, 1.52, 2.8, 4.02, 5.1]).count, 7);
});

for (const minutes of [1, 3, 5]) {
  test(`${minutes} min: stop exactly on deadline, relative to the first hit`, () => {
    const round = new Round(minutes * 60);
    for (let i = 0; i <= minutes * 120 + 1; i++) round.impact(4.5 + i * 0.5);
    assert.equal(round.count, minutes * 120);
    assert.equal(round.remaining(4.5 + minutes * 60), 0);
  });
}

test("a hit after expiry cannot validate a pending restart", () => {
  const round = impacts([0, .5, 1, 59.8, 60.3, 60.8]);
  assert.equal(round.count, 3);
});

test("even the slowest accepted beat survives fractional clock subtraction", () => {
  const beats = Array.from({length: 20}, (_, i) => 3.3 + i * 1.4);
  assert.equal(impacts(beats).count, 20);
});
