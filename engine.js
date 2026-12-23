/*
 * Teachback engine — a teachable-agent simulation.
 *
 * Pip, the virtual pupil, knows ONLY what the learner taught, in the order
 * it was taught. Concepts taught before their prerequisites are retained
 * shakily; misconceptions stay active until the learner explicitly teaches
 * the idea that cures them. Pip then sits an exam that includes transfer
 * questions, and every answer is explained by the state of the lesson.
 *
 * Pure logic, zero dependencies, shared by the browser UI and Node tests.
 */
(function (global) {
  "use strict";

  var KINDS = {
    foundation: { label: "Foundation", blurb: "The idea everything else stands on" },
    mechanism: { label: "Mechanism", blurb: "How it actually works, step by step" },
    edge: { label: "Edge cases", blurb: "Where the simple story breaks" },
    warning: { label: "Misconception guard", blurb: "The wrong idea to kill before it grows" },
    example: { label: "Worked example", blurb: "One concrete trace Pip can imitate" }
  };

  var TOPICS = [
    {
      id: "binary-search",
      title: "Binary Search",
      subject: "Computer Science",
      hook: "Why checking the middle beats scanning — and when it silently fails.",
      pipIntro: "Teach me binary search. I warn you: I believe exactly what you tell me, nothing more.",
      concepts: [
        { id: "sorted", kind: "foundation", title: "The list must be sorted",
          teach: "Binary search only works when the list is sorted. Order is what lets one comparison rule out half the list.",
          keywords: ["sorted", "in order", "ordered list", "must be sorted", "arranged"],
          requires: [] },
        { id: "middle", kind: "mechanism", title: "Compare against the middle",
          teach: "Look at the middle element. If the target is smaller, it can only be in the left half; if bigger, only in the right half.",
          keywords: ["middle", "midpoint", "halfway", "center element", "centre element"],
          requires: ["sorted"] },
        { id: "halve", kind: "mechanism", title: "Every step discards half",
          teach: "Each comparison throws away half of what remains, so a million items need only about 20 checks — that is log2 growth.",
          keywords: ["half", "discard", "log", "halving", "throws away", "eliminate"],
          requires: ["middle"] },
        { id: "invariant", kind: "foundation", title: "The target stays inside the range",
          teach: "Keep a range (low to high) that is guaranteed to contain the target if it exists. Every step shrinks the range but never breaks that promise.",
          keywords: ["range", "invariant", "low and high", "boundaries", "window", "guaranteed"],
          requires: ["sorted"] },
        { id: "termination", kind: "edge", title: "Empty range means 'not here'",
          teach: "If the range becomes empty (low passes high), the target is not in the list. That is how the search knows to stop and report failure.",
          keywords: ["empty", "not found", "low passes high", "stop", "doesn't exist", "not in the list", "absent"],
          requires: ["invariant"] },
        { id: "duplicates", kind: "edge", title: "Duplicates: any match, not the first",
          teach: "With duplicates, binary search returns some matching position — not necessarily the first or last one.",
          keywords: ["duplicate", "first occurrence", "any match", "repeated values", "same value"],
          requires: ["middle"] },
        { id: "unsorted-warning", kind: "warning", title: "Warning: unsorted data breaks it silently",
          teach: "On an unsorted list binary search does not slow down — it lies. It can report 'not found' for a value that is sitting right there.",
          keywords: ["unsorted", "not sorted", "silently", "wrong answer", "fails", "breaks"],
          requires: ["sorted"] },
        { id: "example", kind: "example", title: "Worked example: find 37 in 16 numbers",
          teach: "Trace it: middle is 41, 37 is smaller so go left; middle is 23, go right; middle is 37 — found in 3 checks instead of up to 16.",
          keywords: ["for example", "example", "trace", "suppose", "imagine", "say we"],
          requires: ["middle"] }
      ],
      misconceptions: [
        { id: "any-list", title: "\"It works on any list, just faster\"",
          trigger: "middle", curedBy: ["sorted", "unsorted-warning"],
          description: "Pip learned the middle-checking trick but never learned that sortedness is the precondition, so he applies it everywhere." },
        { id: "first-match", title: "\"It finds the first occurrence\"",
          trigger: "middle", curedBy: ["duplicates"],
          description: "Nobody told Pip about duplicates, so he assumes the match he lands on is the first one." }
      ],
      questions: [
        { id: "bs-q1", transfer: false, requires: ["middle", "halve"],
          prompt: "A sorted list has 1,000,000 items. Roughly how many comparisons does binary search need in the worst case?",
          choices: [
            { text: "About 20", kind: "correct" },
            { text: "About 500,000 — half the list on average", kind: "guess" },
            { text: "About 1,000 — the square root", kind: "guess" }
          ],
          explain: "Each comparison halves the range: 2^20 ≈ 1,000,000, so about 20 checks." },
        { id: "bs-q2", transfer: true, requires: ["sorted", "unsorted-warning"], misconception: "any-list",
          prompt: "Pip runs binary search on the unsorted list [9, 3, 7, 1, 8] looking for 1. What happens?",
          choices: [
            { text: "It may report 'not found' even though 1 is in the list", kind: "correct" },
            { text: "It still finds 1, just more slowly", kind: "misconception" },
            { text: "It crashes with an error", kind: "guess" }
          ],
          explain: "Without sorted order, discarding a half can discard the target. The failure is silent and wrong, not slow." },
        { id: "bs-q3", transfer: false, requires: ["invariant", "middle"],
          prompt: "Why is it safe to throw away half the list after one comparison?",
          choices: [
            { text: "Sortedness guarantees the target cannot be in the discarded half", kind: "correct" },
            { text: "Because the middle element is always the median value", kind: "guess" },
            { text: "Because checking every element is wasteful", kind: "guess" }
          ],
          explain: "The invariant — 'if the target exists, it is inside my range' — survives each halving only because the list is sorted." },
        { id: "bs-q4", transfer: false, requires: ["termination"],
          prompt: "The target is not in the list. How does binary search know to stop?",
          choices: [
            { text: "The search range becomes empty", kind: "correct" },
            { text: "It reaches the last element", kind: "guess" },
            { text: "It counts 20 steps and gives up", kind: "guess" }
          ],
          explain: "When low passes high there is nowhere left the target could be, so it reports 'not found'." },
        { id: "bs-q5", transfer: true, requires: ["duplicates"], misconception: "first-match",
          prompt: "In [2, 5, 5, 5, 5, 9], you need the FIRST 5. Does plain binary search guarantee it?",
          choices: [
            { text: "No — it returns some 5, maybe not the first", kind: "correct" },
            { text: "Yes — it always lands on the first match", kind: "misconception" },
            { text: "Yes — duplicates are skipped automatically", kind: "guess" }
          ],
          explain: "Plain binary search stops at whichever match it lands on. Finding the first needs an extra leftward rule." },
        { id: "bs-q6", transfer: true, requires: ["halve", "sorted"],
          prompt: "Transfer: you are looking up a word in a printed dictionary of 100,000 words. Why does opening near the middle and adjusting work so fast?",
          choices: [
            { text: "Alphabetical order lets each look discard about half the remaining pages", kind: "correct" },
            { text: "Dictionaries put common words near the middle", kind: "guess" },
            { text: "Your eyes can scan a page faster than a list", kind: "guess" }
          ],
          explain: "A dictionary is a sorted list you can binary-search by hand — same invariant, same halving." }
      ],
      flawedLesson: ["middle", "halve", "example"],
      flawedNote: "A typical half-understood lesson: the trick, the speed, an example — but nobody mentioned sortedness."
    },
    {
      id: "fractions",
      title: "Adding Fractions",
      subject: "Mathematics",
      hook: "Why 1/2 + 1/3 is not 2/5 — the most stubborn wrong answer in school maths.",
      pipIntro: "Teach me to add fractions. Fair warning: adding the tops and bottoms looks very tempting to me.",
      concepts: [
        { id: "whole", kind: "foundation", title: "A fraction is part of a whole",
          teach: "1/3 means: take one whole, split it into 3 equal parts, take 1. The denominator names the size of the parts; the numerator counts them.",
          keywords: ["whole", "equal parts", "split into", "parts of"],
          requires: [] },
        { id: "same-whole", kind: "edge", title: "Fractions need the same whole",
          teach: "1/2 of a small pizza can be less than 1/3 of a huge one. Fractions only compare or combine when they refer to the same whole.",
          keywords: ["same whole", "same pizza", "different wholes", "same-sized whole", "whole is the same"],
          requires: ["whole"] },
        { id: "equivalence", kind: "mechanism", title: "Equivalent fractions name the same amount",
          teach: "1/2 = 2/4 = 3/6. Multiplying top and bottom by the same number re-cuts the parts smaller but keeps the amount identical.",
          keywords: ["equivalent", "same amount", "multiply top and bottom", "2/4", "re-cut", "recut"],
          requires: ["whole"] },
        { id: "common-denominator", kind: "mechanism", title: "Common denominator = same-sized parts",
          teach: "To add, first re-cut both fractions into parts of the same size (a common denominator). Then you are just counting parts, so numerators add.",
          keywords: ["common denominator", "same-sized parts", "same size parts", "denominator"],
          requires: ["equivalence"] },
        { id: "magnitude", kind: "foundation", title: "Bigger denominator, smaller pieces",
          teach: "1/8 is smaller than 1/4, even though 8 > 4: cutting a whole into more pieces makes each piece smaller. Fractions live on the number line.",
          keywords: ["number line", "smaller pieces", "bigger denominator", "magnitude", "closer to zero"],
          requires: ["whole"] },
        { id: "add-tops-warning", kind: "warning", title: "Warning: never add the denominators",
          teach: "1/2 + 1/3 is not 2/5. Denominators name part sizes, not counts — adding them is like adding 'halves' and 'thirds' as if they were the same unit.",
          keywords: ["never add", "don't add the denominators", "not 2/5", "adding denominators"],
          requires: ["common-denominator"] },
        { id: "simplify", kind: "edge", title: "Simplify by grouping parts back",
          teach: "4/6 can be regrouped as 2/3: divide top and bottom by their common factor. Same amount, bigger parts, fewer of them.",
          keywords: ["simplify", "reduce", "common factor", "lowest terms"],
          requires: ["equivalence"] },
        { id: "example", kind: "example", title: "Worked example: 1/2 + 1/3 with a chocolate bar",
          teach: "Re-cut the bar into 6 squares: 1/2 is 3 squares, 1/3 is 2 squares, together 5 squares — 5/6 of the bar.",
          keywords: ["for example", "example", "chocolate", "imagine", "suppose"],
          requires: ["common-denominator"] }
      ],
      misconceptions: [
        { id: "add-across", title: "\"Just add the tops and add the bottoms\"",
          trigger: "equivalence", curedBy: ["add-tops-warning", "common-denominator"],
          description: "Pip can re-cut fractions but nobody warned him off the seductive add-across shortcut, so under exam pressure he takes it." },
        { id: "bigger-denominator", title: "\"1/8 > 1/4 because 8 > 4\"",
          trigger: "whole", curedBy: ["magnitude"],
          description: "Pip knows fractions are parts, but nobody taught him that more parts means smaller parts." }
      ],
      questions: [
        { id: "fr-q1", transfer: false, requires: ["common-denominator", "add-tops-warning"], misconception: "add-across",
          prompt: "What is 1/2 + 1/3?",
          choices: [
            { text: "5/6", kind: "correct" },
            { text: "2/5", kind: "misconception" },
            { text: "1/6", kind: "guess" }
          ],
          explain: "Re-cut into sixths: 3/6 + 2/6 = 5/6. Denominators name part size; they never add." },
        { id: "fr-q2", transfer: false, requires: ["magnitude"], misconception: "bigger-denominator",
          prompt: "Which is bigger, 1/8 or 1/4?",
          choices: [
            { text: "1/4 — fewer, bigger pieces", kind: "correct" },
            { text: "1/8 — because 8 is bigger than 4", kind: "misconception" },
            { text: "They are equal", kind: "guess" }
          ],
          explain: "Cutting a whole into 8 makes smaller pieces than cutting it into 4." },
        { id: "fr-q3", transfer: false, requires: ["equivalence"],
          prompt: "Which fraction equals 2/3?",
          choices: [
            { text: "4/6", kind: "correct" },
            { text: "3/4", kind: "guess" },
            { text: "2/6", kind: "guess" }
          ],
          explain: "Multiply top and bottom by 2: same amount, re-cut into sixths." },
        { id: "fr-q4", transfer: true, requires: ["same-whole"],
          prompt: "Transfer: Ana ate 1/2 of her small pizza; Ben ate 1/3 of a family pizza. Who ate more?",
          choices: [
            { text: "Cannot tell — the wholes are different sizes", kind: "correct" },
            { text: "Ana — 1/2 is bigger than 1/3", kind: "guess" },
            { text: "Ben — family pizzas are always bigger", kind: "guess" }
          ],
          explain: "Fractions are relative to their whole. Different wholes, no direct comparison." },
        { id: "fr-q5", transfer: false, requires: ["common-denominator", "simplify"],
          prompt: "What is 1/4 + 1/4, in lowest terms?",
          choices: [
            { text: "1/2", kind: "correct" },
            { text: "2/8", kind: "guess" },
            { text: "1/8", kind: "guess" }
          ],
          explain: "Two quarters make a half: 2/4 regroups to 1/2." },
        { id: "fr-q6", transfer: true, requires: ["magnitude", "equivalence"],
          prompt: "Transfer: a recipe needs 3/4 cup of flour. Your only measure is a 1/4 cup. How many scoops?",
          choices: [
            { text: "3 scoops", kind: "correct" },
            { text: "4 scoops", kind: "guess" },
            { text: "1 scoop, heaped", kind: "guess" }
          ],
          explain: "3/4 is three quarter-sized parts — the numerator counts parts of the size the denominator names." }
      ],
      flawedLesson: ["whole", "equivalence", "example"],
      flawedNote: "A typical lesson: parts, equivalence, a chocolate bar — but the add-across trap was never named."
    },
    {
      id: "photosynthesis",
      title: "Photosynthesis",
      subject: "Biology",
      hook: "Where does a tree's mass actually come from? Most students — and most adults — get this wrong.",
      pipIntro: "Teach me how plants grow. Honestly, I assumed they eat soil like we eat food.",
      concepts: [
        { id: "inputs", kind: "foundation", title: "Inputs: carbon dioxide and water",
          teach: "A plant builds itself from carbon dioxide in the air and water from the roots. The carbon in wood was once CO2 floating past the leaf.",
          keywords: ["carbon dioxide", "co2", "water", "from the air"],
          requires: [] },
        { id: "light-energy", kind: "mechanism", title: "Light supplies the energy",
          teach: "Sunlight is the energy source that powers the building. Light is not an ingredient that becomes mass; it is the electricity, not the bricks.",
          keywords: ["light energy", "sunlight", "energy source", "powers"],
          requires: ["inputs"] },
        { id: "glucose", kind: "mechanism", title: "Glucose stores the energy",
          teach: "The plant assembles glucose, a sugar that stores light energy in chemical bonds. Glucose becomes cellulose, starch, and eventually wood.",
          keywords: ["glucose", "sugar", "stores", "cellulose", "starch"],
          requires: ["inputs", "light-energy"] },
        { id: "oxygen", kind: "edge", title: "Released oxygen comes from water",
          teach: "The oxygen plants release is split off from water molecules — not from the CO2. The CO2's carbon and oxygen mostly end up in the sugar.",
          keywords: ["oxygen comes from water", "split from water", "released oxygen"],
          requires: ["inputs"] },
        { id: "chlorophyll", kind: "foundation", title: "Chlorophyll catches the light",
          teach: "Chlorophyll, the green pigment in chloroplasts, absorbs light (mostly red and blue) and starts the energy conversion.",
          keywords: ["chlorophyll", "chloroplast", "green pigment", "absorbs light"],
          requires: [] },
        { id: "limiting", kind: "edge", title: "Limiting factors cap the rate",
          teach: "More light stops helping when CO2 or temperature becomes the bottleneck. Growth is capped by whichever input is scarcest.",
          keywords: ["limiting factor", "bottleneck", "scarcest", "plateau"],
          requires: ["light-energy"] },
        { id: "soil-warning", kind: "warning", title: "Warning: plants do not eat soil",
          teach: "A tree's dry mass comes overwhelmingly from air, not soil. Soil supplies minerals and water, but a potted plant gains kilograms while the soil loses grams.",
          keywords: ["not from soil", "mass from air", "doesn't eat soil", "soil loses"],
          requires: ["inputs"] },
        { id: "example", kind: "example", title: "Worked example: van Helmont's willow",
          teach: "In 1648 van Helmont grew a willow for 5 years: the tree gained 74 kg, the soil lost only 57 g. The mass came from water and air.",
          keywords: ["for example", "example", "willow", "van helmont", "imagine"],
          requires: ["soil-warning"] }
      ],
      misconceptions: [
        { id: "eats-soil", title: "\"Plants eat soil to grow\"",
          trigger: "inputs", curedBy: ["soil-warning"],
          description: "Pip heard about inputs but nobody confronted his default belief that soil is plant food, so it survives intact." },
        { id: "oxygen-from-co2", title: "\"The oxygen released comes from CO2\"",
          trigger: "glucose", curedBy: ["oxygen"],
          description: "Pip knows the equation's inputs and outputs but not which atoms go where, so he guesses the obvious-but-wrong source." }
      ],
      questions: [
        { id: "ph-q1", transfer: true, requires: ["soil-warning", "inputs"], misconception: "eats-soil",
          prompt: "A tree gains 70 kg of dry mass over years in a pot. The soil loses almost nothing. Where did the mass come from?",
          choices: [
            { text: "Mostly carbon dioxide from the air (plus water)", kind: "correct" },
            { text: "Minerals absorbed from the soil", kind: "misconception" },
            { text: "Sunlight turned directly into wood", kind: "guess" }
          ],
          explain: "Carbon skeletons are built from CO2. Soil contributes water and trace minerals, not bulk mass." },
        { id: "ph-q2", transfer: false, requires: ["oxygen"], misconception: "oxygen-from-co2",
          prompt: "The oxygen a leaf releases comes from splitting which molecule?",
          choices: [
            { text: "Water", kind: "correct" },
            { text: "Carbon dioxide", kind: "misconception" },
            { text: "Glucose", kind: "guess" }
          ],
          explain: "Water is split, releasing O2; CO2 carbon ends up in sugar." },
        { id: "ph-q3", transfer: false, requires: ["light-energy", "glucose"],
          prompt: "What is sunlight's role in photosynthesis?",
          choices: [
            { text: "It supplies energy stored in glucose bonds", kind: "correct" },
            { text: "It is an ingredient that becomes plant mass", kind: "guess" },
            { text: "It warms the leaf so reactions can happen", kind: "guess" }
          ],
          explain: "Light is the power supply; CO2 and water are the building materials." },
        { id: "ph-q4", transfer: false, requires: ["chlorophyll"],
          prompt: "Why are most leaves green?",
          choices: [
            { text: "Chlorophyll absorbs red and blue light and reflects green", kind: "correct" },
            { text: "Green light is the most energetic", kind: "guess" },
            { text: "Plants store green pigment as food", kind: "guess" }
          ],
          explain: "We see the wavelength chlorophyll does not absorb." },
        { id: "ph-q5", transfer: true, requires: ["limiting"],
          prompt: "Transfer: a greenhouse doubles its lamps but growth does not change. Most likely reason?",
          choices: [
            { text: "Another factor — CO2 or temperature — is now limiting", kind: "correct" },
            { text: "Plants get tired of light", kind: "guess" },
            { text: "The lamps are the wrong color of white", kind: "guess" }
          ],
          explain: "Rate is capped by the scarcest input; past the plateau, extra light does nothing." },
        { id: "ph-q6", transfer: true, requires: ["inputs", "glucose"],
          prompt: "Transfer: a sealed terrarium plant survives for years with only light and its own recycled air and water. What must be happening?",
          choices: [
            { text: "Photosynthesis and respiration cycle CO2, O2, and water between plant and microbes", kind: "correct" },
            { text: "The plant slowly eats the soil", kind: "guess" },
            { text: "Nothing — plants do not need inputs once grown", kind: "guess" }
          ],
          explain: "In a closed loop, the plant's outputs feed the microbes whose outputs feed the plant." }
      ],
      flawedLesson: ["inputs", "light-energy", "glucose", "chlorophyll"],
      flawedNote: "A typical textbook lesson: inputs, light, glucose, chlorophyll — but the soil myth was never confronted."
    }
  ];

  function getTopic(topicId) {
    for (var i = 0; i < TOPICS.length; i++) if (TOPICS[i].id === topicId) return TOPICS[i];
    return TOPICS[0];
  }
  function conceptById(topic, id) {
    for (var i = 0; i < topic.concepts.length; i++) if (topic.concepts[i].id === id) return topic.concepts[i];
    return null;
  }

  /* Retention: 1 = solid, 0.45 = shaky (taught before a prerequisite),
   * 0 = never taught. A worked example firms up mechanism concepts. */
  function retention(topic, taughtOrder) {
    var pos = {};
    taughtOrder.forEach(function (id, i) { pos[id] = i; });
    var hasExample = taughtOrder.some(function (id) {
      var c = conceptById(topic, id); return c && c.kind === "example";
    });
    var out = {};
    topic.concepts.forEach(function (c) { out[c.id] = 0; });
    /* Process in teaching order so shakiness propagates: an idea built on
     * a shaky foundation is itself only partly secure. */
    taughtOrder.forEach(function (id) {
      var c = conceptById(topic, id);
      if (!c) return;
      var missing = c.requires.some(function (r) { return !(r in pos) || pos[r] > pos[c.id]; });
      var onShaky = c.requires.some(function (r) { return (out[r] || 0) > 0 && out[r] < 1; });
      var strength = missing ? 0.45 : onShaky ? 0.7 : 1;
      if (hasExample && c.kind === "mechanism" && strength < 0.7) strength = 0.7;
      out[c.id] = strength;
    });
    return out;
  }

  function activeMisconceptions(topic, taughtOrder) {
    var taught = {};
    taughtOrder.forEach(function (id) { taught[id] = true; });
    return topic.misconceptions.filter(function (m) {
      return taught[m.trigger] && !m.curedBy.some(function (id) { return taught[id]; });
    });
  }

  function sequenceIssues(topic, taughtOrder) {
    var pos = {};
    taughtOrder.forEach(function (id, i) { pos[id] = i; });
    var issues = [];
    taughtOrder.forEach(function (id) {
      var c = conceptById(topic, id);
      if (!c) return;
      c.requires.forEach(function (r) {
        if (!(r in pos)) issues.push({ concept: id, missing: r, type: "missing-prerequisite" });
        else if (pos[r] > pos[id]) issues.push({ concept: id, missing: r, type: "taught-out-of-order" });
      });
    });
    return issues;
  }

  /* Pip sits the exam. Deterministic: his answer is a function of the lesson. */
  function evaluate(topic, taughtOrder) {
    var strength = retention(topic, taughtOrder);
    var active = activeMisconceptions(topic, taughtOrder);
    var activeIds = {};
    active.forEach(function (m) { activeIds[m.id] = m; });

    var results = topic.questions.map(function (q) {
      var mastery = Math.min.apply(null, q.requires.map(function (id) { return strength[id] || 0; }));
      var missing = q.requires.filter(function (id) { return (strength[id] || 0) === 0; });
      var shaky = q.requires.filter(function (id) { var s = strength[id] || 0; return s > 0 && s < 1; });
      var chosen, verdict, why;
      var miscChoice = q.choices.filter(function (c) { return c.kind === "misconception"; })[0];
      var correctChoice = q.choices.filter(function (c) { return c.kind === "correct"; })[0];
      var guessChoice = q.choices.filter(function (c) { return c.kind === "guess"; })[0];

      if (q.misconception && activeIds[q.misconception] && miscChoice && mastery < 1) {
        chosen = miscChoice; verdict = "misconception";
        why = "Pip fell for " + activeIds[q.misconception].title + " — the lesson never cured it.";
      } else if (mastery >= 0.7) {
        chosen = correctChoice; verdict = "correct";
        why = (mastery >= 1 ? "Taught solidly: " : "Anchored by the worked example, despite shaky foundations: ") +
              q.requires.map(function (id) { return conceptById(topic, id).title; }).join(" + ") + ".";
      } else if (mastery > 0) {
        chosen = guessChoice; verdict = "shaky";
        why = "Pip half-remembers this — " + shaky.map(function (id) { return conceptById(topic, id).title; }).join(", ") +
              " was taught before its foundation, so it never set.";
      } else {
        chosen = miscChoice || guessChoice; verdict = miscChoice ? "misconception" : "guess";
        why = "Never taught: " + missing.map(function (id) { return conceptById(topic, id).title; }).join(", ") + ". Pip guessed.";
      }
      return {
        question: q, chosen: chosen, correctChoice: correctChoice,
        verdict: verdict, why: why, missing: missing, shaky: shaky
      };
    });

    var correct = results.filter(function (r) { return r.verdict === "correct"; }).length;
    var transfer = results.filter(function (r) { return r.question.transfer; });
    var transferCorrect = transfer.filter(function (r) { return r.verdict === "correct"; }).length;
    var score = Math.round((correct / results.length) * 100);

    return {
      results: results, correct: correct, total: results.length, score: score,
      transferCorrect: transferCorrect, transferTotal: transfer.length,
      activeMisconceptions: active, strength: strength
    };
  }

  function sitExam(topic, taughtOrder) {
    var exam = evaluate(topic, taughtOrder);
    exam.diagnosis = diagnose(topic, taughtOrder, exam.results, exam.strength);
    delete exam.strength;
    return exam;
  }

  /* The single highest-leverage next thing to teach, plus the full picture. */
  function diagnose(topic, taughtOrder, results, strength) {
    var taught = {};
    taughtOrder.forEach(function (id) { taught[id] = true; });
    var blockedBy = {};
    results.forEach(function (r) {
      if (r.verdict === "correct") return;
      r.missing.concat(r.shaky).forEach(function (id) {
        blockedBy[id] = (blockedBy[id] || 0) + 1;
      });
    });
    var untaught = topic.concepts.filter(function (c) { return !taught[c.id]; });
    /* Rank by simulated gain: actually re-sit Pip's exam with each candidate
     * concept appended, so "teach next" is the move that measurably helps. */
    var baseScore = evaluate(topic, taughtOrder).score;
    var gain = {};
    untaught.forEach(function (c) {
      gain[c.id] = evaluate(topic, taughtOrder.concat([c.id])).score - baseScore;
    });
    var ranked = untaught.slice().sort(function (a, b) {
      if (gain[b.id] !== gain[a.id]) return gain[b.id] - gain[a.id];
      return (blockedBy[b.id] || 0) - (blockedBy[a.id] || 0);
    });
    var coverage = Math.round((taughtOrder.length / topic.concepts.length) * 100);
    var solid = topic.concepts.filter(function (c) { return strength[c.id] >= 1; }).length;
    return {
      coverage: coverage,
      solidConcepts: solid,
      totalConcepts: topic.concepts.length,
      sequenceIssues: sequenceIssues(topic, taughtOrder),
      nextToTeach: ranked.length && (blockedBy[ranked[0].id] || 0) > 0 ? ranked[0] : (ranked[0] || null),
      blockedBy: blockedBy,
      teachNextGain: ranked.length ? gain[ranked[0].id] : 0
    };
  }

  var CAUSAL = ["because", "so that", "therefore", "which means", "as a result", "that's why", "this means", "in other words"];
  var EXAMPLE_MARKERS = ["for example", "for instance", "imagine", "suppose", "say you", "like when"];

  /* Free-text teaching: detect which concepts the learner's own words cover. */
  function analyzeExplanation(topic, text) {
    var lower = " " + String(text || "").toLowerCase() + " ";
    var detected = [], missed = [];
    topic.concepts.forEach(function (c) {
      var hit = c.keywords.some(function (k) { return lower.indexOf(k.toLowerCase()) !== -1; });
      (hit ? detected : missed).push(c.id);
    });
    var causal = CAUSAL.filter(function (w) { return lower.indexOf(w) !== -1; }).length;
    var hasExample = EXAMPLE_MARKERS.some(function (w) { return lower.indexOf(w) !== -1; });
    var words = lower.trim() ? lower.trim().split(/\s+/).length : 0;
    var quality = Math.min(100, Math.round(
      (detected.length / topic.concepts.length) * 60 +
      Math.min(causal, 3) * 10 +
      (hasExample ? 10 : 0)
    ));
    return { detected: detected, missed: missed, causalLinks: causal, hasExample: hasExample, words: words, quality: quality };
  }

  function gradeLabel(score) {
    if (score >= 100) return "Pip could teach this back to you";
    if (score >= 80) return "Solid understanding, small gaps";
    if (score >= 50) return "Procedure without the full picture";
    if (score >= 25) return "Fragments — Pip is pattern-matching";
    return "Pip is guessing. The lesson has holes";
  }

  function buildReport(topic, taughtOrder, exam, rounds) {
    var lines = [];
    lines.push("# Teachback report — " + topic.title + " (" + topic.subject + ")");
    lines.push("");
    lines.push("**Pip's score:** " + exam.correct + "/" + exam.total + " (" + exam.score + "%) — " + gradeLabel(exam.score));
    lines.push("**Transfer questions:** " + exam.transferCorrect + "/" + exam.transferTotal + " correct");
    lines.push("**Lesson coverage:** " + exam.diagnosis.coverage + "% of concepts taught, " +
               exam.diagnosis.solidConcepts + "/" + exam.diagnosis.totalConcepts + " solid");
    if (rounds && rounds.length > 1) {
      lines.push("**Rounds:** " + rounds.map(function (r, i) { return "R" + (i + 1) + " " + r + "%"; }).join(" → "));
    }
    lines.push("");
    lines.push("## What was taught (in order)");
    taughtOrder.forEach(function (id, i) {
      var c = conceptById(topic, id);
      lines.push((i + 1) + ". " + c.title + " (" + KINDS[c.kind].label + ")");
    });
    lines.push("");
    lines.push("## Pip's exam");
    exam.results.forEach(function (r) {
      lines.push("- " + (r.verdict === "correct" ? "✓" : "✗") + " " + r.question.prompt);
      lines.push("  - Pip answered: " + r.chosen.text);
      if (r.verdict !== "correct") lines.push("  - Correct: " + r.correctChoice.text);
      lines.push("  - Why: " + r.why);
    });
    if (exam.activeMisconceptions.length) {
      lines.push("");
      lines.push("## Active misconceptions");
      exam.activeMisconceptions.forEach(function (m) {
        lines.push("- " + m.title + " — " + m.description);
      });
    }
    if (exam.diagnosis.nextToTeach) {
      lines.push("");
      lines.push("## Teach next");
      lines.push("**" + exam.diagnosis.nextToTeach.title + "** — " + exam.diagnosis.nextToTeach.teach);
    }
    lines.push("");
    lines.push("---");
    lines.push("Generated by Teachback. Pip only knows what he was taught — his mistakes are a map of the lesson's gaps.");
    return lines.join("\n");
  }

  var api = {
    KINDS: KINDS, TOPICS: TOPICS, getTopic: getTopic, conceptById: conceptById,
    retention: retention, activeMisconceptions: activeMisconceptions,
    sequenceIssues: sequenceIssues, sitExam: sitExam, diagnose: diagnose,
    analyzeExplanation: analyzeExplanation, gradeLabel: gradeLabel, buildReport: buildReport
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.TeachbackEngine = api;
})(typeof window !== "undefined" ? window : globalThis);
