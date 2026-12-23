(function () {
  "use strict";
  var E = window.TeachbackEngine;

  var state = {
    topicId: "binary-search",
    taught: [],           // concept ids in teaching order
    rounds: [],           // exam scores
    lastExam: null,
    showingFlawed: false
  };

  var $ = function (id) { return document.getElementById(id); };
  var topic = function () { return E.getTopic(state.topicId); };

  /* ---------- topic tabs ---------- */
  function renderTabs() {
    var wrap = $("topic-tabs");
    wrap.innerHTML = "";
    E.TOPICS.forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "topic-tab";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", t.id === state.topicId ? "true" : "false");
      b.innerHTML = "";
      b.appendChild(document.createTextNode(t.title));
      var s = document.createElement("small");
      s.textContent = t.subject;
      b.appendChild(s);
      b.addEventListener("click", function () { switchTopic(t.id, true); });
      wrap.appendChild(b);
    });
  }

  function switchTopic(id, loadFlawed) {
    state.topicId = id;
    state.rounds = [];
    state.lastExam = null;
    state.taught = loadFlawed ? topic().flawedLesson.slice() : [];
    state.showingFlawed = !!loadFlawed;
    $("own-text").value = "";
    $("own-chips").innerHTML = "";
    $("own-feedback").textContent = "";
    $("exam-results").innerHTML = "";
    $("diagnosis").innerHTML = "";
    $("exam-foot").hidden = true;
    renderAll();
    say(topic().pipIntro);
  }

  /* ---------- concept builder ---------- */
  function renderConcepts() {
    var t = topic();
    var strength = E.retention(t, state.taught);
    var wrap = $("concept-groups");
    wrap.innerHTML = "";
    Object.keys(E.KINDS).forEach(function (kind) {
      var concepts = t.concepts.filter(function (c) { return c.kind === kind; });
      if (!concepts.length) return;
      var head = document.createElement("div");
      head.className = "group-title";
      head.innerHTML = "<h3></h3><span></span>";
      head.querySelector("h3").textContent = E.KINDS[kind].label;
      head.querySelector("span").textContent = E.KINDS[kind].blurb;
      wrap.appendChild(head);

      var grid = document.createElement("div");
      grid.className = "concept-grid";
      concepts.forEach(function (c) {
        var taught = state.taught.indexOf(c.id) !== -1;
        var shaky = taught && strength[c.id] < 1;
        var b = document.createElement("button");
        b.type = "button";
        b.className = "concept kind-" + kind + (shaky ? " shaky" : "");
        b.setAttribute("aria-pressed", taught ? "true" : "false");
        b.setAttribute("aria-label", (taught ? "Unteach: " : "Teach: ") + c.title);

        var stateDot = document.createElement("span");
        stateDot.className = "c-state";
        stateDot.textContent = taught ? (shaky ? "!" : "✓") : "";
        b.appendChild(stateDot);

        var title = document.createElement("span");
        title.className = "c-title";
        title.textContent = c.title;
        b.appendChild(title);

        var teach = document.createElement("span");
        teach.className = "c-teach";
        teach.textContent = c.teach;
        b.appendChild(teach);

        var missingReq = c.requires.filter(function (r) { return state.taught.indexOf(r) === -1; });
        if (!taught && missingReq.length) {
          var req = document.createElement("span");
          req.className = "c-req";
          req.textContent = "⚠ Needs first: " + missingReq.map(function (r) { return E.conceptById(t, r).title; }).join(", ");
          b.appendChild(req);
        }
        if (shaky) {
          var warn = document.createElement("span");
          warn.className = "c-req";
          warn.textContent = "⚠ Shaky — taught before its foundation";
          b.appendChild(warn);
        }
        b.addEventListener("click", function () { toggleConcept(c.id); });
        grid.appendChild(b);
      });
      wrap.appendChild(grid);
    });
  }

  function toggleConcept(id) {
    var i = state.taught.indexOf(id);
    var c = E.conceptById(topic(), id);
    if (i === -1) {
      state.taught.push(id);
      say("Got it: “" + c.title + ".” " + pipReaction());
    } else {
      state.taught.splice(i, 1);
      say("Okay, forgetting “" + c.title + ".” Are you sure I won't need it?");
    }
    state.showingFlawed = false;
    renderAll();
  }

  function pipReaction() {
    var active = E.activeMisconceptions(topic(), state.taught);
    if (active.length) return "Though I still believe " + active[0].title.toLowerCase() + "…";
    var issues = E.sequenceIssues(topic(), state.taught);
    if (issues.length) return "Hmm, that one feels wobbly without its foundation.";
    return "That one feels solid.";
  }

  /* ---------- knowledge graph ---------- */
  function nodePositions(t) {
    var cols = { foundation: 78, mechanism: 205, edge: 332, warning: 332, example: 452 };
    var rows = {};
    var pos = {};
    t.concepts.forEach(function (c) {
      var col = c.kind;
      rows[col] = (rows[col] || 0) + 1;
      pos[c.id] = { x: cols[col], y: 0, row: rows[col] };
    });
    var counts = {};
    t.concepts.forEach(function (c) { counts[c.kind] = (counts[c.kind] || 0) + 1; });
    t.concepts.forEach(function (c) {
      var n = counts[c.kind];
      pos[c.id].y = n === 1 ? 170 : 62 + (pos[c.id].row - 1) * (216 / Math.max(n - 1, 1));
    });
    return pos;
  }

  function shortLabel(title) {
    var words = title.replace(/^(Warning:|Worked example:)\s*/i, "").split(" ");
    var lines = [""], i = 0;
    words.forEach(function (w) {
      if ((lines[i] + " " + w).trim().length > 13 && lines[i]) { i++; lines[i] = w; }
      else lines[i] = (lines[i] + " " + w).trim();
    });
    return lines.slice(0, 3);
  }

  function renderGraph() {
    var t = topic();
    var strength = E.retention(t, state.taught);
    var pos = nodePositions(t);
    var svg = $("graph");
    var html = "";
    t.concepts.forEach(function (c) {
      c.requires.forEach(function (r) {
        var a = pos[r], b = pos[c.id];
        var lit = strength[r] > 0 && strength[c.id] > 0;
        html += '<line class="edge' + (lit ? " lit" : "") + '" x1="' + a.x + '" y1="' + a.y +
                '" x2="' + b.x + '" y2="' + b.y + '"/>';
      });
    });
    t.concepts.forEach(function (c) {
      var p = pos[c.id];
      var cls = strength[c.id] >= 1 ? "solid" : strength[c.id] > 0 ? "shaky" : "";
      html += '<g class="node ' + cls + '"><circle cx="' + p.x + '" cy="' + p.y + '" r="36"/>';
      var lines = shortLabel(c.title);
      lines.forEach(function (line, i) {
        var dy = (i - (lines.length - 1) / 2) * 13 + 4;
        html += '<text x="' + p.x + '" y="' + (p.y + dy) + '">' + escapeHtml(line) + "</text>";
      });
      html += "</g>";
    });
    svg.innerHTML = html;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  /* ---------- alerts, order, stats ---------- */
  function renderMind() {
    var t = topic();
    var strength = E.retention(t, state.taught);
    var active = E.activeMisconceptions(t, state.taught);
    var issues = E.sequenceIssues(t, state.taught);
    var box = $("mind-alerts");
    box.innerHTML = "";
    active.forEach(function (m) {
      var d = document.createElement("div");
      d.className = "alert alert-misc";
      d.innerHTML = "<strong>Active misconception: " + escapeHtml(m.title) + "</strong>" + escapeHtml(m.description);
      box.appendChild(d);
    });
    if (issues.length) {
      var d2 = document.createElement("div");
      d2.className = "alert alert-seq";
      d2.innerHTML = "<strong>Shaky foundations</strong>" + issues.map(function (i) {
        return "“" + escapeHtml(E.conceptById(t, i.concept).title) + "” " +
          (i.type === "missing-prerequisite" ? "was taught without" : "came before") +
          " “" + escapeHtml(E.conceptById(t, i.missing).title) + ".”";
      }).join("<br>");
      box.appendChild(d2);
    }
    if (state.taught.length === t.concepts.length && !active.length && !issues.length) {
      var d3 = document.createElement("div");
      d3.className = "alert alert-good";
      d3.innerHTML = "<strong>A complete, well-ordered lesson.</strong>Pip has foundations, mechanisms, edge cases, guards, and an example. Send him in.";
      box.appendChild(d3);
    }

    var list = $("order-list");
    list.innerHTML = "";
    state.taught.forEach(function (id) {
      var c = E.conceptById(t, id);
      var li = document.createElement("li");
      li.textContent = c.title;
      var tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = E.KINDS[c.kind].label + (strength[id] < 1 ? " · shaky" : "");
      li.appendChild(tag);
      list.appendChild(li);
    });
    $("order-empty").hidden = state.taught.length > 0;

    var solid = t.concepts.filter(function (c) { return strength[c.id] >= 1; }).length;
    $("stat-coverage").textContent = Math.round((state.taught.length / t.concepts.length) * 100) + "%";
    $("stat-solid").textContent = solid + "/" + t.concepts.length;
    $("stat-score").textContent = state.rounds.length ? state.rounds[state.rounds.length - 1] + "%" : "—";
    $("topic-hook").textContent = t.hook;
    var note = $("flawed-note");
    note.hidden = !state.showingFlawed;
    if (state.showingFlawed) note.textContent = "Loaded: " + t.flawedNote + " Send Pip to the exam and watch where it breaks — then fix the lesson.";
  }

  function say(text) { $("pip-speech").textContent = text; }

  function setMouth(score) {
    var mouth = $("pip-mouth");
    if (score === null) mouth.setAttribute("d", "M88 104 Q100 112 112 104");
    else if (score >= 80) mouth.setAttribute("d", "M86 102 Q100 118 114 102");
    else if (score >= 50) mouth.setAttribute("d", "M88 108 Q100 104 112 108");
    else mouth.setAttribute("d", "M88 112 Q100 102 112 112");
  }

  /* ---------- own words ---------- */
  function analyzeOwnWords() {
    var t = topic();
    var text = $("own-text").value;
    var result = E.analyzeExplanation(t, text);
    if (!text.trim()) {
      $("own-feedback").textContent = "Write something first — even two sentences will reveal gaps.";
      return;
    }
    result.detected.forEach(function (id) {
      if (state.taught.indexOf(id) === -1) state.taught.push(id);
    });
    state.showingFlawed = false;
    var chips = $("own-chips");
    chips.innerHTML = "";
    t.concepts.forEach(function (c) {
      var hit = result.detected.indexOf(c.id) !== -1;
      var chip = document.createElement("span");
      chip.className = "chip " + (hit ? "hit" : "miss");
      chip.textContent = (hit ? "✓ " : "✗ ") + c.title;
      chips.appendChild(chip);
    });
    $("own-feedback").textContent =
      "Your words covered " + result.detected.length + "/" + t.concepts.length + " ideas · " +
      result.causalLinks + " causal link" + (result.causalLinks === 1 ? "" : "s") +
      (result.hasExample ? " · example included" : " · no example") +
      " · explanation quality " + result.quality + "/100. Missed ideas are crossed out — Pip still doesn't know them.";
    say(result.detected.length
      ? "I learned " + result.detected.length + " idea" + (result.detected.length === 1 ? "" : "s") + " from your words. The crossed-out ones? Never mentioned."
      : "I… didn't actually learn anything from that. Try naming the key ideas explicitly.");
    renderAll();
  }

  /* ---------- exam ---------- */
  function runExam(scroll) {
    var t = topic();
    var exam = E.sitExam(t, state.taught);
    state.lastExam = exam;
    state.rounds.push(exam.score);
    setMouth(exam.score);
    say(exam.score >= 80
      ? "That felt… solid. I think I could explain this to someone else now."
      : exam.score >= 50
        ? "I got some right, but a few questions felt like traps you never warned me about."
        : "Ouch. I answered exactly what you taught me — and it wasn't enough.");

    var wrap = $("exam-results");
    wrap.innerHTML = "";

    var banner = document.createElement("div");
    banner.className = "score-banner";
    banner.innerHTML =
      '<div class="score-big">' + exam.score + '%</div>' +
      '<div><div class="grade">' + escapeHtml(E.gradeLabel(exam.score)) + '</div>' +
      '<div class="transfer">Pip scored ' + exam.correct + "/" + exam.total +
      " · transfer questions " + exam.transferCorrect + "/" + exam.transferTotal +
      " · lesson coverage " + exam.diagnosis.coverage + "%</div></div>";
    wrap.appendChild(banner);

    exam.results.forEach(function (r, i) {
      var card = document.createElement("article");
      card.className = "q-card " + r.verdict;
      var badge = { correct: "✓ Correct", misconception: "✗ Misconception", shaky: "✗ Shaky", guess: "✗ Guessed" }[r.verdict];
      card.innerHTML =
        '<div class="q-meta"><span class="q-badge badge-' + r.verdict + '">' + badge + "</span>" +
        (r.question.transfer ? '<span class="q-badge badge-transfer">Transfer</span>' : "") +
        '<span>Question ' + (i + 1) + " of " + exam.total + "</span></div>" +
        '<p class="q-prompt">' + escapeHtml(r.question.prompt) + "</p>" +
        '<p class="q-answer"><span class="who">Pip answered:</span> ' + escapeHtml(r.chosen.text) + "</p>" +
        (r.verdict !== "correct"
          ? '<p class="q-answer"><span class="who">Correct:</span> ' + escapeHtml(r.correctChoice.text) + "</p>"
          : "") +
        '<p class="q-why">' + escapeHtml(r.why) + " " + escapeHtml(r.question.explain) + "</p>";
      wrap.appendChild(card);
      var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setTimeout(function () { card.classList.add("show"); }, reduced ? 0 : 180 * (i + 1));
    });

    var diag = $("diagnosis");
    var d = exam.diagnosis;
    var html = '<div class="diagnosis"><h3>Diagnosis — what your lesson is missing</h3>';
    if (exam.score === 100) {
      html += "<p>Pip aced it, transfer included. The real test now: teach a harder topic, or explain this one in your own words above and see if your words cover what the cards did.</p>";
    } else {
      if (exam.activeMisconceptions.length) {
        html += "<p><strong>Active misconceptions:</strong> " +
          exam.activeMisconceptions.map(function (m) { return escapeHtml(m.title); }).join("; ") +
          ". These are not careless errors — they are wrong models your lesson never confronted.</p>";
      }
      if (d.sequenceIssues.length) {
        html += "<p><strong>Sequence problems:</strong> " + d.sequenceIssues.length +
          " idea(s) were taught before their foundations and never set. Re-teaching in order costs nothing and fixes retention.</p>";
      }
      if (d.nextToTeach) {
        html += '<p class="next-teach">Teach next: <strong>' + escapeHtml(d.nextToTeach.title) + "</strong></p>" +
          "<p>" + escapeHtml(d.nextToTeach.teach) + "</p>" +
          "<p>Teachback simulated re-sitting the exam with each missing idea added; this one helps most" +
          (d.teachNextGain > 0 ? " (projected +" + d.teachNextGain + " points)" : "") +
          ". Add it above, then re-run the exam and watch the round score move.</p>";
      }
    }
    html += "</div>";
    diag.innerHTML = html;
    $("exam-foot").hidden = false;
    renderRounds();
    renderMind();
    if (scroll) $("exam-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderRounds() {
    var wrap = $("rounds");
    wrap.innerHTML = "";
    state.rounds.forEach(function (score, i) {
      var s = document.createElement("span");
      s.className = "round" + (i === state.rounds.length - 1 ? " latest" : "");
      s.textContent = "R" + (i + 1) + " · " + score + "%";
      wrap.appendChild(s);
    });
  }

  /* ---------- export ---------- */
  function report() {
    return E.buildReport(topic(), state.taught, state.lastExam, state.rounds);
  }
  function downloadReport() {
    var blob = new Blob([report()], { type: "text/markdown" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "teachback-" + state.topicId + "-report.md";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function copyReport() {
    var done = function () { $("copy-feedback").textContent = "Copied."; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(report()).then(done, function () {
        $("copy-feedback").textContent = "Copy failed — use the download instead.";
      });
    } else {
      $("copy-feedback").textContent = "Clipboard unavailable — use the download instead.";
    }
  }

  function renderAll() {
    renderTabs();
    renderConcepts();
    renderGraph();
    renderMind();
    renderRounds();
  }

  /* ---------- wiring ---------- */
  $("exam-btn").addEventListener("click", function () { runExam(false); });
  $("hero-exam").addEventListener("click", function () { runExam(true); });
  $("load-flawed").addEventListener("click", function () { switchTopic(state.topicId, true); });
  $("clear-lesson").addEventListener("click", function () {
    switchTopic(state.topicId, false);
    say("A blank slate. Teach me from the foundations up — I'll tell you when something feels wobbly.");
  });
  $("analyze-btn").addEventListener("click", analyzeOwnWords);
  $("export-btn").addEventListener("click", downloadReport);
  $("copy-btn").addEventListener("click", copyReport);

  /* First paint: the flawed lesson is loaded and Pip is confident.
   * The judge's first click reveals the gap. */
  switchTopic("binary-search", true);
  setMouth(null);
})();
