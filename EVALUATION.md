# Teachback — evaluation design

ConstructEd weights "Depth of Evaluation and Planning" at 20%. This document
separates three things that hackathon write-ups often blur: what we have
**measured**, what we have **designed but not yet run**, and what would make
us **change our minds**.

## 1. What we measured (in-silico, reproducible)

All numbers below come from `engine.js` and are locked in by 14 automated
tests (`npm test`). They validate the simulation's internal behavior — they
are **not** evidence of learning gains in humans.

| Check | Result | What it proves |
|---|---|---|
| Complete, well-ordered lesson (3 topics) | Pip 100%, all transfer correct | The exam is passable by teaching well; no trick questions |
| Empty lesson | Pip 0%, all guesses | No free marks; score reflects the lesson, not luck |
| Typical flawed lessons | 17% / 17% / 50%, transfer 0/3, 0/2, 1/3 | Half-understood teaching produces exactly the failure ConstructEd describes: procedure without transfer |
| Misconception persistence | Add-across, soil myth, any-list all survive until their guard concept is taught | Wrong models are cured by confrontation, not by more content around them |
| Order ablation | Same 8 concepts: 100% ordered vs 33% shuffled | Sequence is a real variable in the model, not decoration |
| Worked-example effect | Anchors shaky mechanisms (pass) but cannot cure misconceptions | Examples help retention; they don't fix wrong models |
| "Teach next" recommendation | Following it gains +16 to +33 points | The diagnosis is simulated, so its advice is falsifiable in-product |

## 2. What we designed but have not run (classroom pilot)

**Question.** Does teaching Pip improve the *teacher's* transfer performance
more than an equal time of restudy or practice questions?

**Design.** Within one class (target n ≈ 60, two sessions):

- Pre-test: 6 items per topic (3 near, 3 transfer), misconception-coded
  distractors, isomorphic to Pip's exam but not identical.
- Random assignment to three arms, 25 minutes each:
  A) Teachback (teach → exam → diagnose → reteach),
  B) practice questions with feedback (same items, self-directed),
  C) restudy (same concept cards as reading material).
- Post-test immediately, delayed test at 1 week (transfer items only).
- Process measures: time on task, number of reteach rounds, whether the
  "teach next" advice was followed.

**Pre-registered success criteria.** We will claim the concept works only if
A > B on delayed transfer by ≥ 0.3 SD, and A ≥ B on near items. If A only
wins on time-on-task, Teachback is an engagement tool, not a learning tool,
and we will say so.

**Threats we already see.** Novelty effect (mitigate: second session a week
later); topic familiarity differences (counterbalance topics across arms);
teacher effects (same facilitator script); keyword-stuffing the free-text
mode (log explanation quality vs. gains to detect gaming).

## 3. Product evaluation (usability)

- **10-second test:** a first-time visitor should be able to say what Pip is
  and what the big button does. The page preloads a flawed lesson so the
  first click produces the core insight (confident pupil, transfer failure,
  named misconception).
- **Accessibility:** full keyboard operation, aria-pressed concept cards,
  live regions for Pip's speech and alerts, reduced-motion support,
  color-independent verdict badges (✓/✗ + text, not color alone).
- **Privacy:** zero network calls, zero storage; explanations never leave
  the page. Safe for classroom use without accounts or consent forms for
  data processing.

## 4. Roadmap, in dependency order

1. **Topic-authoring tool** — teachers define concepts, prerequisites,
   misconceptions, and questions in a form; export/import as JSON. This is
   the scaling bottleneck: the engine is general, content is not.
2. **Classroom dashboard** — aggregate (anonymous) misconception frequency
   across a class, so a teacher sees "70% of my students never cured
   add-across" before the real exam does.
3. **Constructed-response exam** — Pip answers in sentences assembled from
   taught concepts, exposing reasoning chains multiple choice hides.
4. **Spaced reteaching** — Pip "forgets" shaky concepts over days,
   scheduling reteach rounds like a real pupil's memory.
5. **Optional LLM explanation feedback** — only as a clearly-labeled,
   bring-your-own-key enhancement; the deterministic core stays auditable
   and free.

## 5. Risks and honest limitations

- **Content quality is the product.** A wrong misconception map teaches
  wrong diagnoses. Mitigation: topics authored from documented
  misconception literature, reviewed by subject teachers in the pilot.
- **Keyword detection** for free text can miss unusual phrasing and can be
  gamed. It is positioned as a mirror ("here is what your words covered"),
  never as a grade.
- **Multiple choice ceiling.** Pip's exam can certify recognition-level
  transfer, not production. Roadmap item 3 addresses this.
- **Protégé-effect evidence is promising, not settled.** Chase et al.
  (2009) is a small-base result; later syntheses find moderate,
  condition-dependent effects. Our pilot is designed to test, not assume.
