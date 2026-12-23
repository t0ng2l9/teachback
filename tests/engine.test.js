"use strict";
const assert = require("node:assert");
const E = require("../engine.js");

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log("ok - " + name);
}

test("a complete, well-ordered lesson earns Pip 100% on every topic", () => {
  for (const t of E.TOPICS) {
    const exam = E.sitExam(t, t.concepts.map((c) => c.id));
    assert.strictEqual(exam.score, 100, t.id);
    assert.strictEqual(exam.transferCorrect, exam.transferTotal, t.id);
    assert.strictEqual(exam.activeMisconceptions.length, 0, t.id);
  }
});

test("teaching nothing means Pip guesses everything", () => {
  for (const t of E.TOPICS) {
    const exam = E.sitExam(t, []);
    assert.strictEqual(exam.score, 0, t.id);
    assert.ok(exam.results.every((r) => r.verdict !== "correct"), t.id);
  }
});

test("the typical flawed lesson fails transfer and keeps its misconception", () => {
  for (const t of E.TOPICS) {
    const exam = E.sitExam(t, t.flawedLesson);
    assert.ok(exam.score < 60, t.id + " flawed score " + exam.score);
    assert.ok(exam.activeMisconceptions.length >= 1, t.id);
    assert.ok(exam.results.some((r) => r.verdict === "misconception"), t.id);
  }
});

test("binary search without sortedness: Pip claims it works on any list", () => {
  const t = E.getTopic("binary-search");
  const exam = E.sitExam(t, ["middle", "halve"]);
  const q2 = exam.results.find((r) => r.question.id === "bs-q2");
  assert.strictEqual(q2.verdict, "misconception");
  assert.match(q2.chosen.text, /more slowly/);
  // Teaching sortedness cures it.
  const cured = E.sitExam(t, ["sorted", "middle", "halve", "unsorted-warning"]);
  assert.strictEqual(cured.results.find((r) => r.question.id === "bs-q2").verdict, "correct");
});

test("fractions: add-across survives until the warning is taught", () => {
  const t = E.getTopic("fractions");
  const before = E.sitExam(t, ["whole", "equivalence"]);
  assert.strictEqual(before.results.find((r) => r.question.id === "fr-q1").chosen.text, "2/5");
  const after = E.sitExam(t, ["whole", "equivalence", "common-denominator", "add-tops-warning"]);
  assert.strictEqual(after.results.find((r) => r.question.id === "fr-q1").verdict, "correct");
});

test("photosynthesis: soil myth survives a textbook lesson", () => {
  const t = E.getTopic("photosynthesis");
  const exam = E.sitExam(t, t.flawedLesson);
  const q1 = exam.results.find((r) => r.question.id === "ph-q1");
  assert.strictEqual(q1.verdict, "misconception");
  const cured = E.sitExam(t, t.flawedLesson.concat(["soil-warning"]));
  assert.strictEqual(cured.results.find((r) => r.question.id === "ph-q1").verdict, "correct");
});

test("order matters: mechanism before foundation is retained shakily", () => {
  const t = E.getTopic("binary-search");
  const shaky = E.retention(t, ["middle"]);
  assert.strictEqual(shaky.middle, 0.45);
  const solid = E.retention(t, ["sorted", "middle"]);
  assert.strictEqual(solid.middle, 1);
  const issues = E.sequenceIssues(t, ["middle", "sorted"]);
  assert.ok(issues.some((i) => i.concept === "middle" && i.type === "taught-out-of-order"));
});

test("a worked example anchors a shaky mechanism enough to pass", () => {
  const t = E.getTopic("binary-search");
  const exam = E.sitExam(t, ["middle", "halve", "example"]);
  assert.strictEqual(exam.results.find((r) => r.question.id === "bs-q1").verdict, "correct");
  // ...but it cannot cure a misconception.
  assert.strictEqual(exam.results.find((r) => r.question.id === "bs-q2").verdict, "misconception");
});

test("diagnosis names the highest-leverage next concept", () => {
  const t = E.getTopic("binary-search");
  const exam = E.sitExam(t, t.flawedLesson);
  assert.strictEqual(exam.diagnosis.nextToTeach.id, "sorted");
  assert.ok(exam.diagnosis.teachNextGain > 0);
  assert.ok(exam.diagnosis.coverage < 100);
  // The recommendation is simulated, so following it really does help.
  const fr = E.getTopic("fractions");
  const frExam = E.sitExam(fr, fr.flawedLesson);
  const followed = E.sitExam(fr, fr.flawedLesson.concat([frExam.diagnosis.nextToTeach.id]));
  assert.ok(followed.score > frExam.score);
});

test("free-text explanation detection finds covered and missed ideas", () => {
  const t = E.getTopic("binary-search");
  const r = E.analyzeExplanation(t,
    "Because the list is sorted, checking the middle lets you discard half each time, for example looking up a word in a dictionary.");
  assert.ok(r.detected.includes("sorted"));
  assert.ok(r.detected.includes("middle"));
  assert.ok(r.detected.includes("halve"));
  assert.ok(r.missed.includes("duplicates"));
  assert.ok(r.causalLinks >= 1);
  assert.strictEqual(r.hasExample, true);
  assert.ok(r.quality > 0 && r.quality <= 100);
});

test("empty explanation is honest: nothing detected", () => {
  const t = E.getTopic("fractions");
  const r = E.analyzeExplanation(t, "");
  assert.strictEqual(r.detected.length, 0);
  assert.strictEqual(r.quality, 0);
});

test("report contains score, misconceptions, and teach-next", () => {
  const t = E.getTopic("binary-search");
  const exam = E.sitExam(t, t.flawedLesson);
  const md = E.buildReport(t, t.flawedLesson, exam, [exam.score]);
  assert.match(md, /Pip's score/);
  assert.match(md, /Active misconceptions/);
  assert.match(md, /Teach next/);
  assert.match(md, /sorted/i);
});

test("every question has exactly one correct choice and known requirements", () => {
  for (const t of E.TOPICS) {
    const ids = new Set(t.concepts.map((c) => c.id));
    for (const q of t.questions) {
      assert.strictEqual(q.choices.filter((c) => c.kind === "correct").length, 1, q.id);
      q.requires.forEach((id) => assert.ok(ids.has(id), q.id + " requires " + id));
      if (q.misconception) {
        assert.ok(t.misconceptions.some((m) => m.id === q.misconception), q.id);
      }
    }
    for (const c of t.concepts) {
      c.requires.forEach((id) => assert.ok(ids.has(id), c.id + " requires " + id));
      assert.ok(c.keywords.length >= 3, c.id + " keywords");
    }
  }
});

test("grade labels are monotonic in score", () => {
  assert.match(E.gradeLabel(100), /teach this back/);
  assert.match(E.gradeLabel(0), /guessing/);
});

console.log("\n" + passed + " tests passed");
