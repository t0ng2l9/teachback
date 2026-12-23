# 🎓 Teachback — You don't know it until Pip can use it

**Grades reward right answers. Understanding is something else.**

Teachback gives you a pupil, Pip, who knows *only what you teach him, in the
order you teach it*. Build a lesson from concept cards — or explain the topic
in your own words — then send Pip into an exam that includes transfer
questions in new contexts. Every mistake he makes is explained by the state
of your lesson: the idea you never taught, the foundation you skipped, the
misconception you never confronted.

Built for **ConstructEd 2026** (App/Software Development; Understand &
Diagnose + Support & Empower themes).

## The problem

College readiness keeps falling while GPAs hold steady: students can produce
right answers without the understanding those answers were supposed to
certify. Quizzes mostly measure recognition and procedure. They rarely
reveal *which* wrong model a learner is running — "add the tops and
bottoms", "plants eat soil", "binary search works on any list" — because a
right answer can hide a wrong model, and a wrong answer doesn't say which
model produced it.

Teaching exposes it. Research on teachable agents (the *protégé effect*,
Chase et al. 2009) shows students who believe they are teaching a virtual
pupil study longer and learn more than students learning for themselves.
Teachback turns that finding into a diagnostic instrument: your pupil's
exam script is a map of your own gaps.

## How it works

1. **Build the lesson.** Three topics (Binary Search, Adding Fractions,
   Photosynthesis), each with 8 concept cards in five kinds: Foundation,
   Mechanism, Edge cases, Misconception guard, Worked example. Click to
   teach; order matters.
2. **Or explain in your own words.** Teachback detects which ideas your
   explanation actually covers, counts causal links ("because…", "which
   means…"), checks for an example, and crosses out what you skipped.
3. **Watch Pip's knowledge graph.** Solid = taught on its foundations.
   Dashed = taught before its prerequisite, so it never set. Shakiness
   propagates to everything built on top.
4. **Send Pip to the exam.** Six questions per topic, half of them transfer
   problems (dictionaries, pizzas, greenhouses). Pip answers
   deterministically from his knowledge state — misconceptions included.
5. **Read the diagnosis.** Active misconceptions, sequence problems, and a
   *simulated* "teach next" recommendation: Teachback re-sits the exam with
   each missing idea added and recommends the one that measurably helps.
6. **Iterate.** Fix the lesson, re-run, watch round scores (R1 → R2 → …)
   move. Export a Markdown teacher report.

The page opens with a typical half-understood binary-search lesson already
loaded — the trick, the speed, an example, but nobody mentioned sortedness.
One click on "Send Pip to the exam" shows the failure.

## The simulation model

Pip is **not an LLM**. He is a small, fully inspectable knowledge-state
model (`engine.js`, zero dependencies):

- **Retention** — a concept taught before its prerequisites is retained at
  0.45; built on a shaky foundation, 0.7; a worked example anchors shaky
  mechanisms to 0.7. Solid teaching is 1.0.
- **Misconceptions** — each is triggered by partial teaching and stays
  active until a specific "guard" concept cures it, mirroring how real
  wrong models survive until explicitly confronted.
- **Exam** — each question requires specific concepts. Pip answers
  correctly only if they are solid (≥ 0.7); an active misconception makes
  him choose its signature wrong answer; otherwise he guesses — and the
  report says exactly why.
- **Diagnosis** — missing/shaky concepts are ranked by simulated score
  gain, not heuristics.

Determinism is a feature: a teacher (or judge) can inspect exactly why Pip
answered as he did. An LLM pupil would be charming and unauditable.

## Self-evaluation (reproducible: `npm test`, 14 tests)

| Lesson | Pip's score | Transfer |
|---|---|---|
| Binary Search, typical flawed lesson | 17% | 0/3 |
| Adding Fractions, typical flawed lesson | 17% | 0/2 |
| Photosynthesis, typical flawed lesson | 50% | 1/3 |
| Any topic, complete well-ordered lesson | 100% | all |
| Same 8 binary-search concepts, shuffled order | 33% (vs 100% ordered) | — |
| Flawed lesson + simulated "teach next" | +16 to +33 points | — |

See [EVALUATION.md](EVALUATION.md) for the full evaluation design, pilot
plan, and limitations.

## Run it

No build step, no dependencies, no account, no network calls.

```bash
open index.html            # or:
python3 -m http.server 8000   # then visit http://localhost:8000
npm test                   # 14 engine tests, Node only
```

## Files

| File | Role |
|---|---|
| `index.html` | Page structure and copy |
| `styles.css` | Paper-and-ink design system, responsive, reduced-motion aware |
| `engine.js` | Topics, retention/misconception model, exam, diagnosis, explanation analysis, report (browser + Node) |
| `app.js` | Lesson builder, knowledge graph, exam flow, export |
| `tests/engine.test.js` | 14 dependency-free tests |
| `DEVPOST.md` | Submission write-up draft |
| `DEMO_SCRIPT.md` | Demo video script |
| `EVALUATION.md` | Evaluation design and pilot plan |

## Limitations, honestly

- Three hand-authored topics. The model generalizes, but authoring a good
  misconception map takes subject expertise; a topic-authoring tool is the
  obvious next step.
- Free-text detection is keyword-based: it can miss a well-phrased idea in
  unusual words, and can be gamed by keyword stuffing. It is a mirror, not
  a grader.
- Pip's exam is multiple choice. Constructed-response answers would probe
  deeper but need scoring this prototype deliberately avoids faking.
- No classroom pilot yet — [EVALUATION.md](EVALUATION.md) specifies one,
  with pre-registered success criteria, rather than claiming results we
  don't have.

## AI-use disclosure

AI tools (Muse, an AI agent) were used to help design, write, and test the
code and copy, under the entrant's direction. ConstructEd 2026 explicitly
permits AI assistants and coding agents and states disclosure does not
affect scoring. Note the irony we designed around: the *product* contains
no AI at runtime — Pip is a deterministic simulation, because a diagnostic
tool must be auditable.

## References

- Chase, C. C., Chin, D. B., Oppezzo, M. A., & Schwartz, D. L. (2009).
  Teachable agents and the protégé effect: Increasing the effort towards
  learning. *Journal of Science Education and Technology*, 18(4), 334–352.
- Nestojko, J. F., Bui, D. C., Kornell, N., & Bjork, R. A. (2014).
  Expecting to teach enhances learning and organization of knowledge in
  free recall of text passages. *Memory & Cognition*, 42(7), 1038–1048.

## License

MIT
