/* Eklavya lesson page.
   A lesson is a small HTML file that loads this script and calls Eklavya.start({...}).
   This file draws every screen, so lessons only ever contain content.

   Check a lesson and pack it into one self-contained file:
     node lesson.js path/to/lesson.html
   Print only the content of a finished lesson:
     node lesson.js --show path/to/lesson.html
   The content format is described in ../lesson-format.md */
(function (root) {
  "use strict";

  var NAMES = {
    guess: "Guess first", idea: "One idea", flow: "Watch it work", simulate: "Play with it",
    layers: "Open it up", compare: "Pick one", predict: "Predict", recall: "From memory", teach: "Say it back"
  };
  var VISUAL = ["flow", "simulate", "layers", "compare"];

  /* ---------- checking a lesson ---------- */

  function words(s) { return String(s || "").trim().split(/\s+/).filter(Boolean).length; }

  function formula(src, ids) {
    return new Function(ids.join(","), "return (" + src + ");");
  }

  function check(L) {
    var errors = [], warnings = [];
    if (!L || typeof L !== "object") return { errors: ["The lesson has no content."], warnings: [] };
    function need(o, keys, where) {
      keys.forEach(function (k) {
        if (o == null || o[k] === undefined || o[k] === null || o[k] === "") errors.push(where + ": '" + k + "' is missing.");
      });
    }
    function list(o, key, where, min) {
      if (!o || !Array.isArray(o[key]) || o[key].length < (min || 1)) {
        errors.push(where + ": '" + key + "' needs at least " + (min || 1) + ".");
        return [];
      }
      return o[key];
    }
    function short(text, max, where) {
      if (words(text) > max) warnings.push(where + ": " + words(text) + " words. Keep it to " + max + ".");
    }
    function options(q, where) {
      var o = list(q, "options", where, 2);
      if (o.length && o.filter(function (x) { return x.ok; }).length !== 1) errors.push(where + ": exactly one option needs ok: true.");
      o.forEach(function (x, i) { need(x, ["t"], where + " option " + (i + 1)); });
    }

    need(L, ["topic", "title", "goal"], "Lesson");
    var steps = list(L, "steps", "Lesson", 3);
    steps.forEach(function (s, i) {
      var at = "Step " + (i + 1) + " (" + s.type + ")";
      if (!NAMES[s.type]) { errors.push(at + ": unknown type. Use one of: " + Object.keys(NAMES).join(", ") + "."); return; }

      if (s.type === "guess" || s.type === "predict") {
        list(s, "questions", at).forEach(function (q, n) {
          var w = at + " question " + (n + 1);
          need(q, ["q", "why"], w); options(q, w); short(q.q, 45, w); short(q.why, 45, w);
        });
      }
      if (s.type === "idea") {
        need(s, ["title", "text"], at); short(s.text, 60, at);
        if (s.match) {
          list(s, "match", at).forEach(function (m, n) { need(m, ["yours", "new"], at + " match " + (n + 1)); });
          need(s, ["stops"], at);
        }
      }
      if (s.type === "flow") {
        need(s, ["title"], at);
        var ids = list(s, "nodes", at, 2).map(function (n, k) {
          need(n, ["id", "label", "col", "row", "does", "without"], at + " node " + (k + 1));
          if (String(n.label).length > 15 || String(n.sub || "").length > 21) warnings.push(at + " node " + (k + 1) + ": text may not fit the box. Label up to 15 letters, sub up to 21.");
          if (n.col > 4) warnings.push(at + " node " + (k + 1) + ": more than 4 columns gets hard to read.");
          return n.id;
        });
        (s.links || []).forEach(function (l) {
          l.forEach(function (id) { if (ids.indexOf(id) < 0) errors.push(at + ": link uses unknown node '" + id + "'."); });
        });
        list(s, "runs", at).forEach(function (r, k) {
          var w = at + " run " + (k + 1);
          need(r, ["name"], w);
          if (r.ask) { need(r.ask, ["q", "why"], w + " ask"); options(r.ask, w + " ask"); }
          list(r, "hops", w, 2).forEach(function (h, n) {
            need(h, ["from", "to", "say"], w + " hop " + (n + 1)); short(h.say, 35, w + " hop " + (n + 1));
            [h.from, h.to].forEach(function (id) { if (ids.indexOf(id) < 0) errors.push(w + " hop " + (n + 1) + ": unknown node '" + id + "'."); });
          });
        });
        if ((s.runs || []).length < 2) warnings.push(at + ": add a second run where something breaks.");
      }
      if (s.type === "simulate") {
        need(s, ["title", "ask", "worked", "leavesOut"], at);
        var inputs = list(s, "inputs", at);
        inputs.forEach(function (x, n) { need(x, ["id", "label", "min", "max", "step", "value"], at + " input " + (n + 1)); });
        var names = inputs.map(function (x) { return x.id; }), vals = inputs.map(function (x) { return x.value; });
        var test = function (src, w, number) {
          try {
            var v = formula(src, names).apply(null, vals);
            if (number && !isFinite(v)) errors.push(w + ": the formula does not give a number.");
          } catch (e) { errors.push(w + ": formula problem: " + e.message); }
        };
        list(s, "outputs", at).forEach(function (o, n) {
          var w = at + " output " + (n + 1); need(o, ["label", "formula", "max"], w); if (o.formula) test(o.formula, w, true);
        });
        (s.challenges || []).forEach(function (c, n) { need(c, ["say", "goal"], at + " challenge " + (n + 1)); if (c.goal) test(c.goal, at + " challenge " + (n + 1)); });
        list(s, "why", at).forEach(function (y, n) { need(y, ["when", "say"], at + " why " + (n + 1)); if (y.when) test(y.when, at + " why " + (n + 1)); });
      }
      if (s.type === "layers") {
        need(s, ["title"], at);
        list(s, "layers", at, 2).forEach(function (y, n) { need(y, ["name", "does", "connects", "ask", "breaks"], at + " layer " + (n + 1)); short(y.does, 35, at + " layer " + (n + 1)); });
      }
      if (s.type === "compare") {
        need(s, ["title"], at);
        var cols = list(s, "columns", at, 2);
        list(s, "rows", at).forEach(function (r, n) {
          need(r, ["label"], at + " row " + (n + 1));
          if (!r.values || r.values.length !== cols.length) errors.push(at + " row " + (n + 1) + ": needs " + cols.length + " values.");
        });
        list(s, "cases", at).forEach(function (c, n) {
          need(c, ["q", "why"], at + " case " + (n + 1));
          if (cols.indexOf(c.answer) < 0) errors.push(at + " case " + (n + 1) + ": 'answer' must be one of the columns.");
        });
      }
      if (s.type === "recall") list(s, "questions", at).forEach(function (q, n) { need(q, ["q", "answer"], at + " question " + (n + 1)); });
      if (s.type === "teach") need(s, ["ask"], at);
    });

    var types = steps.map(function (s) { return s.type; });
    if (types.indexOf("guess") !== 0) errors.push("Lesson: the first step must be a 'guess', before anything is taught.");
    if (types.length && types[types.length - 1] !== "teach") errors.push("Lesson: the last step must be 'teach'.");
    if (!types.some(function (t) { return VISUAL.indexOf(t) >= 0; })) errors.push("Lesson: add at least one visual step (" + VISUAL.join(", ") + ").");
    if (types.length > 8) warnings.push("Lesson: " + types.length + " steps is long. Split it into two lessons.");
    if (!L.sources || !L.sources.length) warnings.push("Lesson: no sources listed, so nothing here can be checked.");
    return { errors: errors, warnings: warnings };
  }

  /* ---------- run from the command line ---------- */

  if (typeof document === "undefined") {
    if (typeof module !== "undefined" && require.main === module) {
      var show = process.argv[2] === "--show", file = process.argv[show ? 3 : 2];
      if (!file) { console.log("Usage: node lesson.js path/to/lesson.html"); process.exit(2); }
      var fs = require("fs"), vm = require("vm");
      var html = fs.readFileSync(file, "utf8"), found = null, bad = null, spots = 0;
      // The engine tag is either the short src form or a copy packed in by an earlier run.
      var tag = /<script data-engine>[\s\S]*?<\/script>|<script[^>]*\ssrc="[^"]*lesson\.js"[^>]*><\/script>/;
      var content = html.replace(tag, function () { spots++; return ""; });
      if (show) { console.log(content); process.exit(0); }
      if (!spots) bad = "The page has no <script src=\"...lesson.js\"></script> line.";
      content.replace(/<script>([\s\S]*?)<\/script>/g, function (_, code) {
        try { vm.runInNewContext(code, { Eklavya: { start: function (l) { found = l; } } }); }
        catch (e) { bad = "The lesson script has an error: " + e.message; }
      });
      var res = check(found && JSON.parse(JSON.stringify(found)));
      if (bad) res.errors.unshift(bad);
      res.errors.forEach(function (e) { console.log("ERROR   " + e); });
      res.warnings.forEach(function (w) { console.log("WARNING " + w); });
      if (!res.errors.length) {
        // A literal closing script tag in this file would end the packed script early.
        var engine = fs.readFileSync(__filename, "utf8").split("</" + "script").join("<\\/script");
        fs.writeFileSync(file, html.replace(tag, function () { return "<script data-engine>\n" + engine + "</script>"; }));
      }
      console.log(res.errors.length ? "Not ready: " + res.errors.length + " error(s)." : "Lesson is ready. It is now one file that opens anywhere.");
      process.exit(res.errors.length ? 1 : 0);
    }
    if (typeof module !== "undefined") module.exports = { check: check };
    return;
  }

  /* ---------- small helpers ---------- */

  var SVG = "http://www.w3.org/2000/svg";
  var still = root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // h("button.main", {onclick: f}, "text", child, ...) builds an element. Text is never parsed as HTML.
  function h(sel, props) {
    var p = sel.split("."), el = document.createElement(p[0]);
    if (p.length > 1) el.className = p.slice(1).join(" ");
    fill(el, props, [].slice.call(arguments, 2));
    return el;
  }
  function s(tag, props) {
    var el = document.createElementNS(SVG, tag);
    fill(el, props, [].slice.call(arguments, 2));
    return el;
  }
  function fill(el, props, kids) {
    for (var k in props || {}) {
      if (k.slice(0, 2) === "on") el[k] = props[k];
      else if (props[k] !== null && props[k] !== undefined) el.setAttribute(k, props[k]);
    }
    kids.forEach(function add(c) {
      if (Array.isArray(c)) c.forEach(add);
      else if (c !== null && c !== undefined && c !== false) el.appendChild(c.nodeType ? c : document.createTextNode(c));
    });
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
  function live() { return h("p.note", { "aria-live": "polite", "aria-atomic": "true" }); }
  function shuffled(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function choices(opts, pick) {
    return h("div.choices", null, shuffled(opts).map(function (o) {
      return h("button.choice", { type: "button", onclick: function () { pick(o); } }, o.t);
    }));
  }

  /* ---------- the screens ---------- */
  // Every screen gets (step, me). me.log(text) adds to the report, me.done() unlocks Next.

  var draw = {};

  // Questions one at a time, with no reaction until the last one is answered.
  draw.guess = draw.predict = function (st, me) {
    var box = h("div"), picked = [], n = 0;
    function ask() {
      clear(box);
      var q = st.questions[n];
      if (st.questions.length > 1) box.appendChild(h("p.count", null, "Question " + (n + 1) + " of " + st.questions.length));
      box.appendChild(h("h2", null, q.q));
      box.appendChild(choices(q.options, function (o) { picked.push(o); n++; n < st.questions.length ? ask() : review(); }));
      if (st.type === "guess" && n === 0) box.appendChild(h("p.note", null, "A wrong guess is fine. It helps the answer stick."));
      me.focus(box);
    }
    function review() {
      clear(box);
      box.appendChild(h("h2", null, st.questions.length > 1 ? "How your guesses compare" : "Here is what happens"));
      st.questions.forEach(function (q, i) {
        var right = q.options.filter(function (o) { return o.ok; })[0], ok = !!picked[i].ok;
        box.appendChild(h("div.result" + (ok ? ".right" : ".wrong"), null,
          st.questions.length > 1 && h("p.asked", null, q.q),
          h("p", null, h("b", null, ok ? "You got it: " : "You said: "), picked[i].t),
          !ok && h("p", null, h("b", null, "Really: "), right.t),
          h("p.why", null, q.why)));
        me.log((ok ? "RIGHT" : "WRONG") + " | " + q.q + " | said: " + picked[i].t);
      });
      me.focus(box); me.done();
    }
    ask();
    return box;
  };

  draw.idea = function (st, me) {
    me.done();
    return h("div", null,
      h("h2", null, st.title),
      h("p.big", null, st.text),
      st.match && h("div.match", null,
        h("p.head", null, "What you know"), h("span"), h("p.head", null, "The new idea"),
        st.match.map(function (m) { return [h("p.yours", null, m.yours), h("span.arrow", { "aria-hidden": "true" }, "\u2192"), h("p.new", null, m.new)]; })),
      st.stops && h("p.stops", null, h("b", null, "Where this stops being true: "), st.stops));
  };

  draw.flow = function (st, me) {
    var W = 200, H = 122, NW = 164, NH = 76;
    var cols = Math.max.apply(null, st.nodes.map(function (n) { return n.col; })), rows = Math.max.apply(null, st.nodes.map(function (n) { return n.row; }));
    var at = {}, seen = {}, run = null, hop = -1, guess = null, told = {};
    st.nodes.forEach(function (n) { at[n.id] = { x: (n.col - 0.5) * W, y: (n.row - 0.5) * H, n: n }; });

    var msg = s("g", { "class": "msg" }, s("rect", { x: -17, y: -12, width: 34, height: 24, rx: 4 }), s("path", { d: "M-15,-9 L0,3 L15,-9" }));
    var cards = {}, lines = {};
    var svg = s("svg", { viewBox: "0 0 " + cols * W + " " + rows * H, role: "group", "aria-label": "Map: " + st.nodes.map(function (n) { return n.label; }).join(", ") });
    (st.links || []).forEach(function (l) {
      var a = at[l[0]], b = at[l[1]], line = s("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, "class": "link" });
      lines[l[0] + ">" + l[1]] = lines[l[1] + ">" + l[0]] = line; svg.appendChild(line);
    });
    st.nodes.forEach(function (n) {
      var p = at[n.id], open = function () { inspect(n); };
      cards[n.id] = s("g", { "class": "node", tabindex: "0", role: "button", "aria-label": n.label + ". Show what it does.", transform: "translate(" + p.x + "," + p.y + ")", onclick: open,
        onkeydown: function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } } },
        s("rect", { x: -NW / 2, y: -NH / 2, width: NW, height: NH, rx: 10 }),
        s("text", { y: n.sub ? -5 : 7, "class": "label" }, n.label),
        n.sub && s("text", { y: 19, "class": "sub" }, n.sub));
      svg.appendChild(cards[n.id]);
    });
    svg.appendChild(msg);

    var tabs = h("div.tabs"), say = h("div.say", { "aria-live": "polite" }), data = h("div.data"), info = h("div.info"), bar = h("div.bar");

    function inspect(n) {
      clear(info); info.className = "info on";
      fill(info, null, [h("p", null, h("b", null, n.label + ": "), n.does), h("p", null, h("b", null, "Without it: "), n.without)]);
    }
    function place(id, off) {
      var p = at[id]; msg.style.transform = "translate(" + p.x + "px," + (p.y - NH / 2 - (off ? 0 : 4)) + "px)";
    }
    function paint(jump) {
      var r = run, x = hop >= 0 ? r.hops[hop] : null;
      Object.keys(cards).forEach(function (id) { cards[id].setAttribute("class", "node" + (x && x.to === id ? (x.fail ? " bad" : " here") : "") + ((r.down || []).indexOf(id) >= 0 ? " down" : "") + (r.hops.some(function (q) { return q.from === id || q.to === id; }) || (r.down || []).indexOf(id) >= 0 ? "" : " idle")); });
      Object.keys(lines).forEach(function (k) { lines[k].setAttribute("class", "link"); });
      if (x && lines[x.from + ">" + x.to]) lines[x.from + ">" + x.to].setAttribute("class", "link hot" + (x.fail ? " bad" : ""));
      msg.setAttribute("class", "msg" + (x && x.fail ? " bad" : ""));
      msg.style.transition = still || jump ? "none" : "";
      if (x) {
        if (!jump && !still) { msg.style.transition = "none"; place(x.from); msg.getBoundingClientRect(); msg.style.transition = ""; }
        place(x.to);
      } else place(r.hops[0].from);

      clear(say); clear(data); clear(bar);
      var last = hop === r.hops.length - 1;
      if (r.ask && guess === null) {
        fill(say, null, [h("p.count", null, "Before you watch"), h("p.big", null, r.ask.q)]);
        say.appendChild(choices(r.ask.options, function (o) { guess = o; paint(true); }));
        return;
      }
      if (!x) fill(say, null, [h("p.big", null, r.ask ? "Locked in. Now watch what really happens." : "Press Send and follow the message.")]);
      else fill(say, null, [h("p.count", null, "Move " + (hop + 1) + " of " + r.hops.length), h("p.big", null, x.say)]);
      if (x && x.data) {
        var before = hop > 0 ? r.hops[hop - 1].data || {} : {};
        data.appendChild(h("p.head", null, "What the message carries"));
        Object.keys(x.data).forEach(function (k) {
          data.appendChild(h("div.row" + (before[k] !== x.data[k] ? ".fresh" : ""), null, h("span", null, k), h("code", null, String(x.data[k]))));
        });
      }
      if (last && r.ask) {
        var right = r.ask.options.filter(function (o) { return o.ok; })[0];
        say.appendChild(h("div.result" + (guess.ok ? ".right" : ".wrong"), null, h("p", null, h("b", null, guess.ok ? "You called it: " : "You said: "), guess.t), !guess.ok && h("p", null, h("b", null, "Really: "), right.t), h("p.why", null, r.ask.why)));
        if (!told[r.name]) { told[r.name] = 1; me.log((guess.ok ? "RIGHT" : "WRONG") + " | " + r.ask.q + " | said: " + guess.t); }
      }
      if (hop >= 0) bar.appendChild(h("button", { type: "button", onclick: function () { hop--; paint(true); } }, "Step back"));
      if (!last) bar.appendChild(h("button.main", { type: "button", onclick: function () { hop++; paint(); } }, hop < 0 ? "Send" : "Next move"));
      else {
        seen[r.name] = 1;
        var left = st.runs.filter(function (q) { return !seen[q.name]; })[0];
        if (left) bar.appendChild(h("button.main", { type: "button", onclick: function () { choose(left); } }, "Try: " + left.name));
        else me.done();
        tabsPaint();
      }
      if (hop >= 0 && !last) { var b = bar.querySelector(".main"); b.focus({ preventScroll: true }); }
    }
    function choose(r) { run = r; hop = -1; guess = null; tabsPaint(); paint(true); }
    function tabsPaint() {
      clear(tabs);
      if (st.runs.length > 1) st.runs.forEach(function (r) {
        tabs.appendChild(h("button.tab", { type: "button", "aria-pressed": String(r === run), onclick: function () { choose(r); } }, (seen[r.name] ? "\u2713 " : "") + r.name));
      });
    }
    choose(st.runs[0]);
    return h("div", null, h("h2", null, st.title), tabs, h("div.stage", null, svg), bar, h("div.split", null, say, data), h("p.hint", null, "Click any box to see what it does."), info);
  };

  draw.simulate = function (st, me) {
    var ids = st.inputs.map(function (x) { return x.id; }), v = {}, won = {}, open = false, first = null;
    st.inputs.forEach(function (x) { v[x.id] = +x.value; });
    function run(f) { return formula(f, ids).apply(null, ids.map(function (k) { return v[k]; })); }
    function num(n, d) { return Number(n).toLocaleString(undefined, { maximumFractionDigits: d === undefined ? 0 : d }); }
    function unit(x) { return x.unit ? " " + x.unit : ""; }
    var outs = h("div.outs"), why = live(), goals = h("div.goals"), err = h("p.err", { "aria-live": "polite", id: "sim-err" });

    var sliders = st.inputs.map(function (x) {
      var out = h("output", null, num(x.value, 2) + unit(x));
      return h("label.slider", null, h("span", null, x.label, out), h("input", { type: "range", min: x.min, max: x.max, step: x.step, value: x.value,
        oninput: function (e) { v[x.id] = +e.target.value; out.textContent = num(v[x.id], 2) + unit(x); if (open) paint(); else err.textContent = "Write your prediction first, then move this."; } }));
    });
    function paint() {
      clear(outs); clear(goals);
      st.outputs.forEach(function (o) {
        var n = run(o.formula), pct = Math.max(0, Math.min(100, n / o.max * 100)), over = o.limit !== undefined && n > o.limit;
        outs.appendChild(h("div.out" + (over ? ".over" : ""), null, h("p", null, o.label, h("b", null, num(n, o.decimals) + unit(o))),
          h("div.track", null, h("div.fillbar", { style: "width:" + pct + "%" }), o.limit !== undefined && h("i", { style: "left:" + Math.min(100, o.limit / o.max * 100) + "%", title: o.limitLabel || "Limit" })),
          o.limit !== undefined && h("small", null, (o.limitLabel || "Limit") + ": " + num(o.limit, 2) + unit(o))));
      });
      var hit = st.why.filter(function (y) { return run(y.when); })[0];
      why.textContent = hit ? hit.say : "";
      (st.challenges || []).forEach(function (c, i) {
        if (!won[i] && run(c.goal)) { won[i] = 1; me.log("SOLVED | " + c.say); }
        goals.appendChild(h("p" + (won[i] ? ".won" : ""), null, (won[i] ? "\u2713 " : "\u25CB ") + c.say));
      });
      if (!(st.challenges || []).length || Object.keys(won).length === st.challenges.length) me.done();
    }
    var guess = h("input", { type: "text", id: "sim-guess", "aria-describedby": "sim-err", oninput: function () { err.textContent = ""; } });
    var gate = h("form.gate", { onsubmit: function (e) {
      e.preventDefault(); first = guess.value.trim();
      if (!first) { err.textContent = "Type a prediction first. A rough one is fine."; return; }
      open = true; me.log("PREDICTED | " + st.ask + " | said: " + first);
      gate.replaceWith(h("p.note", null, "You predicted: " + first)); paint();
    } }, h("label", { "for": "sim-guess" }, st.ask), h("div.inline", null, guess, h("button.main", { type: "submit" }, "Lock it in")), err);
    outs.appendChild(h("p.note", null, "The result appears after your prediction."));
    return h("div", null, h("h2", null, st.title), gate, h("div.split.even", null, h("div", null, sliders), h("div", null, outs, why)), goals,
      h("details", null, h("summary", null, "Check the math"), h("p", null, st.worked), h("p", null, h("b", null, "Left out: "), st.leavesOut)));
  };

  draw.layers = function (st, me) {
    var depth = 0, asked = false, box = h("div"), nest = h("div"), side = h("div.say", { "aria-live": "polite" });
    function paint() {
      clear(nest); clear(side);
      var here = nest;
      st.layers.forEach(function (y, i) {
        var d = h("div.layer" + (i === depth ? ".here" : i > depth ? ".shut" : ""), null, h("p", null, i > depth ? "?" : y.name));
        here.appendChild(d); here = d;
      });
      var y = st.layers[depth], last = depth === st.layers.length - 1;
      fill(side, null, [h("p.count", null, "Layer " + (depth + 1) + " of " + st.layers.length), h("p.big", null, y.does), h("p", null, h("b", null, "Connects to: "), y.connects)]);
      if (!asked) {
        var err = h("p.err", { "aria-live": "polite", id: "lay-err" }), inp = h("input", { type: "text", id: "lay-in", "aria-describedby": "lay-err", oninput: function () { err.textContent = ""; } });
        side.appendChild(h("form.gate", { onsubmit: function (e) {
          e.preventDefault(); var t = inp.value.trim();
          if (!t) { err.textContent = "Take a guess first."; return; }
          me.log("ANSWERED | " + y.ask + " | said: " + t); asked = t; paint();
        } }, h("label", { "for": "lay-in" }, y.ask), h("div.inline", null, inp, h("button.main", { type: "submit" }, "Check")), err));
      } else {
        fill(side, null, [h("div.result", null, h("p", null, h("b", null, "You said: "), asked), h("p", null, h("b", null, "What breaks: "), y.breaks))]);
        if (last) me.done(); else side.appendChild(h("button.main", { type: "button", onclick: function () { depth++; asked = false; paint(); } }, "Open the next layer"));
      }
    }
    paint(); fill(box, null, [h("h2", null, st.title), h("div.split.even", null, nest, side)]);
    return box;
  };

  draw.compare = function (st, me) {
    var n = 0, quiz = h("div.say", { "aria-live": "polite" });
    function ask() {
      clear(quiz); var c = st.cases[n];
      fill(quiz, null, [h("p.count", null, "Which one fits? " + (n + 1) + " of " + st.cases.length), h("p.big", null, c.q)]);
      quiz.appendChild(h("div.choices.across", null, st.columns.map(function (col) {
        return h("button.choice", { type: "button", onclick: function () {
          var ok = col === c.answer; me.log((ok ? "RIGHT" : "WRONG") + " | " + c.q + " | said: " + col);
          quiz.removeChild(quiz.lastChild);
          quiz.appendChild(h("div.result" + (ok ? ".right" : ".wrong"), null, h("p", null, h("b", null, ok ? "Yes: " : "You said " + col + ". Really: "), c.answer), h("p.why", null, c.why)));
          n++;
          if (n < st.cases.length) quiz.appendChild(h("button.main", { type: "button", onclick: ask }, "Next case")); else me.done();
        } }, col);
      })));
    }
    ask();
    return h("div", null, h("h2", null, st.title), h("div.scroll", null, h("table", null,
      h("thead", null, h("tr", null, h("td"), st.columns.map(function (c) { return h("th", { scope: "col" }, c); }))),
      h("tbody", null, st.rows.map(function (r) { return h("tr", null, h("th", { scope: "row" }, r.label), r.values.map(function (x) { return h("td", null, x); })); })))), quiz);
  };

  // Answer all from memory with a 1 to 5 confidence, then mark. Sure-but-wrong comes first.
  draw.recall = function (st, me) {
    var box = h("div"), got = [], n = 0;
    function ask() {
      clear(box); var q = st.questions[n], sure = 0, err = h("p.err", { "aria-live": "polite", id: "rec-err" });
      var inp = h("textarea", { rows: 2, id: "rec-in", "aria-describedby": "rec-err", oninput: function () { err.textContent = ""; } });
      var dots = [1, 2, 3, 4, 5].map(function (k) { return h("button.dot", { type: "button", "aria-pressed": "false", onclick: function () { sure = k; err.textContent = ""; dots.forEach(function (d, i) { d.setAttribute("aria-pressed", String(i + 1 === k)); }); } }, String(k)); });
      fill(box, null, [h("p.count", null, "Question " + (n + 1) + " of " + st.questions.length + ". No looking back."), h("label", { "for": "rec-in" }, h("h2", null, q.q)), inp,
        h("div.sure", null, h("span", null, "How sure? 1 is a guess, 5 is certain."), dots), err,
        h("button.main", { type: "button", onclick: function () {
          if (!inp.value.trim()) { err.textContent = "Write something, even a guess."; return; }
          if (!sure) { err.textContent = "Pick how sure you are."; return; }
          got.push({ q: q, a: inp.value.trim(), sure: sure }); n++; n < st.questions.length ? ask() : mark();
        } }, "Save answer")]);
      me.focus(box);
    }
    function mark() {
      clear(box); box.appendChild(h("h2", null, "Mark yourself honestly"));
      var left = got.length;
      got.sort(function (a, b) { return b.sure - a.sure; }).forEach(function (g) {
        var row = h("div.result"), pick = h("div.inline", null, ["Right", "Not quite"].map(function (t, i) {
          return h("button", { type: "button", onclick: function () {
            row.className = "result " + (i ? "wrong" : "right"); pick.replaceWith(h("p.why", null, i && g.sure >= 4 ? "You were sure and it was wrong. Fix this one first." : i ? "It comes back tomorrow." : "Good."));
            me.log((i ? "WRONG" : "RIGHT") + " (sure " + g.sure + "/5) | " + g.q.q + " | said: " + g.a);
            if (!--left) me.done();
          } }, t);
        }));
        fill(row, null, [h("p.asked", null, g.q.q), h("p", null, h("b", null, "You (" + g.sure + "/5): "), g.a), h("p", null, h("b", null, "Answer: "), g.q.answer), pick]);
        box.appendChild(row);
      });
      me.focus(box);
    }
    ask(); return box;
  };

  draw.teach = function (st, me) {
    var err = h("p.err", { "aria-live": "polite", id: "tea-err" }), ta = h("textarea", { rows: 5, id: "tea-in", "aria-describedby": "tea-err", oninput: function () { err.textContent = ""; } });
    var btn = h("button.main", { type: "button", onclick: function () {
      var t = ta.value.trim(); if (words(t) < 5) { err.textContent = "Write at least one full sentence."; return; }
      me.log("EXPLAINED | " + st.ask + " | said: " + t); btn.textContent = "Saved"; me.done();
    } }, "Save my explanation");
    return h("div", null, h("label", { "for": "tea-in" }, h("h2", null, st.ask)), h("p.note", null, "No notes. Your teacher in the chat will find the weak spots."), ta, err, btn);
  };

  /* ---------- the frame around the screens ---------- */

  function start(L) {
    var res = check(L);
    var go = function () { document.head.appendChild(h("style", null, CSS)); clear(document.body); res.errors.length ? broken(res.errors) : lesson(L); };
    document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", go) : go();
  }

  function broken(errors) {
    document.body.appendChild(h("main.frame", null, h("h2", null, "This lesson needs a fix"), h("p", null, "Copy these lines back into the chat:"), h("pre", null, errors.join("\n"))));
  }

  function lesson(L) {
    document.title = L.title;
    var key = "eklavya:" + L.topic + ":" + L.title, S = { at: 0, done: {}, log: {}, parked: [] };
    try { S = Object.assign(S, JSON.parse(localStorage.getItem(key) || "{}")); } catch (e) { /* storage is optional */ }
    if (!(S.at >= 0 && S.at <= L.steps.length)) S.at = 0;
    function keep() { try { localStorage.setItem(key, JSON.stringify(S)); } catch (e) { /* storage is optional */ } }

    var rail = h("div.rail", { "aria-hidden": "true" }), name = h("p.where"), screen = h("section.screen", { tabindex: "-1" });
    var back = h("button", { type: "button", onclick: function () { S.at--; show(); } }, "Back");
    var next = h("button.main", { type: "button", onclick: function () { S.at++; show(); } }, "Next");
    var skip = h("button.quiet", { type: "button", onclick: function () { S.log[S.at] = (S.log[S.at] || []).concat("SKIPPED | " + NAMES[L.steps[S.at].type]); S.done[S.at] = 1; S.at++; show(); } }, "Skip this");

    var plist = h("ul"), perr = h("p.err", { "aria-live": "polite", id: "park-err" }), pin = h("input", { type: "text", id: "park", "aria-describedby": "park-err", oninput: function () { perr.textContent = ""; } });
    var park = h("form.park", { onsubmit: function (e) {
      e.preventDefault(); var t = pin.value.trim();
      if (!t) { perr.textContent = "Type a question first."; return; }
      S.parked.push({ q: t, on: S.at < L.steps.length ? NAMES[L.steps[S.at].type] : "End" }); pin.value = ""; keep(); parked(); if (S.at === L.steps.length) show();
    } }, h("label", { "for": "park" }, "Question in your head?"), h("p.note", null, "Park it here and keep going. You'll get the answer at the end."), h("div.inline", null, pin, h("button", { type: "submit" }, "Park")), perr, plist);
    function parked() { clear(plist); S.parked.forEach(function (p, i) { plist.appendChild(h("li", null, p.q, h("button.quiet", { type: "button", "aria-label": "Remove: " + p.q, onclick: function () { S.parked.splice(i, 1); keep(); parked(); if (S.at === L.steps.length) show(); } }, "\u00D7"))); }); }

    function report() {
      var out = ["EKLAVYA LESSON REPORT", "Topic: " + L.topic, "Lesson: " + L.title, ""];
      L.steps.forEach(function (st, i) { (S.log[i] || []).forEach(function (l) { out.push("- " + l); }); });
      out.push("", "Parked questions:");
      S.parked.length ? S.parked.forEach(function (p) { out.push("- " + p.q + " (during: " + p.on + ")"); }) : out.push("- none");
      return out.join("\n");
    }
    function end() {
      var text = report(), ta = h("textarea.report", { rows: 10, readonly: "", "aria-label": "Lesson report" }), ok = live();
      ta.value = text;
      var all = [].concat.apply([], Object.keys(S.log).map(function (k) { return S.log[k]; }));
      var bad = all.filter(function (l) { return /^WRONG/.test(l); }), skipped = all.filter(function (l) { return /^SKIPPED/.test(l); });
      return h("div", null, h("h2", null, "Last thing: take this back to your teacher"),
        h("p.big", null, (bad.length ? bad.length + (bad.length === 1 ? " thing" : " things") + " to look at again. " : skipped.length ? "" : "Nothing missed. ") + (skipped.length ? skipped.length + (skipped.length === 1 ? " step" : " steps") + " skipped. " : "") + (S.parked.length ? S.parked.length + " parked " + (S.parked.length === 1 ? "question" : "questions") + " to answer." : "")),
        h("button.main", { type: "button", onclick: function () {
          var manual = function () { ta.focus(); ta.select(); var done = false; try { done = document.execCommand("copy"); } catch (e) { /* fall through */ } ok.textContent = done ? "Copied. Paste it into the chat." : "Press Ctrl+C or Cmd+C, then paste it into the chat."; };
          navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text).then(function () { ok.textContent = "Copied. Paste it into the chat."; }, manual) : manual();
        } }, "Copy my report"), ok, ta,
        L.sources && L.sources.length && h("div.sources", null, h("p.head", null, "Where this lesson comes from"), h("ul", null, L.sources.map(function (x) { return h("li", null, /^https?:/.test(x) ? h("a", { href: x, target: "_blank", rel: "noopener" }, x) : x); }))),
        h("button.quiet", { type: "button", onclick: function () { S = { at: 0, done: {}, log: {}, parked: [] }; keep(); parked(); show(); } }, "Start this lesson again"));
    }
    var top = h("header", null, h("p.topic", null, L.topic), h("h1", null, L.title), h("p.goal", null, "After this you can: " + L.goal), rail, name);
    function show() {
      top.className = S.at ? "slim" : ""; keep(); clear(screen); clear(rail);
      var i = S.at, fin = i === L.steps.length;
      L.steps.concat(1).forEach(function (_, k) { rail.appendChild(h("i" + (k < i ? ".past" : k === i ? ".now" : ""))); });
      name.textContent = fin ? "Finished" : NAMES[L.steps[i].type] + ", step " + (i + 1) + " of " + L.steps.length;
      var buttons = function () { back.hidden = i === 0; next.hidden = fin || !S.done[i]; skip.hidden = fin || !!S.done[i]; };
      buttons();
      if (fin) screen.appendChild(end());
      else {
        var fresh = true; // redoing a step replaces its old results
        screen.appendChild(draw[L.steps[i].type](L.steps[i], {
          log: function (t) { if (fresh) { S.log[i] = []; fresh = false; } S.log[i].push(t); keep(); },
          done: function () { S.done[i] = 1; keep(); buttons(); },
          focus: function () { if (screen.contains(document.activeElement) || document.activeElement === document.body) screen.focus({ preventScroll: true }); }
        }));
      }
      screen.focus({ preventScroll: true }); root.scrollTo(0, 0);
    }
    document.body.appendChild(h("div.frame", null,
      top, h("div.cols", null, h("main", null, screen, h("nav", null, back, skip, next)), h("aside", null, park))));
    parked(); show();
  }

  var CSS = [
    ":root{--paper:#f4f6f3;--card:#fff;--ink:#17211e;--soft:#56635f;--line:#d5dcd7;--key:#0b6b5b;--onkey:#fff;--tint:#e1efea;--hot:#d9541e;--hottint:#fdeee6;--bad:#b0281a;--badtint:#fbeae7;color-scheme:light dark}",
    "@media(prefers-color-scheme:dark){:root{--paper:#121816;--card:#1a221f;--ink:#e9efec;--soft:#a0aea9;--line:#33403b;--key:#5cc9b1;--onkey:#08211b;--tint:#1d3831;--hot:#ff8a55;--hottint:#3a241a;--bad:#ff8d7e;--badtint:#3a1f1b}}",
    "*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.55 'Segoe UI Variable Text','Segoe UI',system-ui,-apple-system,sans-serif}",
    ".frame{max-width:1180px;margin:0 auto;padding:28px 24px 60px}h1{font-size:30px;line-height:1.2;margin:2px 0 4px;letter-spacing:-.01em}h2{font-size:24px;line-height:1.3;margin:0 0 16px;text-wrap:balance}p{margin:0 0 10px}",
    ".topic{color:var(--key);font-weight:600;margin:0}.goal,.note,.hint,.where,.count{color:var(--soft)}.hint,.count,.where,small{font-size:14px}.where{margin:0 0 18px}",
    ".slim .topic,.slim .goal{display:none}.slim h1{font-size:18px;margin:0}.slim .rail{margin:10px 0 6px}.slim .where{margin:0 0 12px}",
    ".rail{display:flex;gap:5px;margin:16px 0 8px}.rail i{flex:1;height:6px;border-radius:3px;background:var(--line)}.rail .past{background:var(--key)}.rail .now{background:var(--hot)}",
    ".cols{display:grid;grid-template-columns:minmax(0,1fr) 268px;gap:24px;align-items:start}main{min-width:0}.screen{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:26px;outline:none}",
    "nav{display:flex;justify-content:flex-end;gap:10px;margin-top:16px}nav button:first-child{margin-right:auto}",
    "button{font:inherit;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:9px;padding:9px 16px;cursor:pointer}button:hover{border-color:var(--key)}button.main{background:var(--key);border-color:var(--key);color:var(--onkey);font-weight:600}button.main:hover{filter:brightness(1.08)}button.quiet{border-color:transparent;background:none;color:var(--soft)}",
    ":focus-visible{outline:3px solid var(--hot);outline-offset:2px}.screen:focus-visible{outline:none}",
    "input[type=text],textarea{font:inherit;width:100%;min-width:0;color:inherit;background:var(--paper);border:1px solid var(--line);border-radius:9px;padding:9px 12px}textarea{resize:vertical;display:block}.inline{display:flex;gap:8px}.err{color:var(--bad);font-size:14px;min-height:22px;margin:4px 0}",
    ".choices{display:grid;gap:10px;margin:0 0 12px}.choices.across{grid-template-columns:repeat(auto-fit,minmax(140px,1fr))}.choice{text-align:left;padding:13px 16px}.choice:hover{background:var(--tint)}",
    ".big{font-size:19px;line-height:1.5;max-width:62ch}.result{border:1px solid var(--line);border-radius:10px;padding:13px 16px;margin:0 0 12px}.result p{margin:0 0 4px}.result.right{background:var(--tint);border-color:var(--key)}.result.wrong{background:var(--badtint);border-color:var(--bad)}.asked{font-weight:600}.why{color:var(--soft)}",
    ".match{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px 14px;align-items:center;margin:20px 0}.match p{margin:0}.head{font-size:14px;color:var(--soft);margin:0 0 6px}.yours,.new{padding:11px 14px;border-radius:9px;border:1px solid var(--line);align-self:stretch}.new{background:var(--tint);border-color:var(--key)}.arrow{color:var(--key);font-size:20px}.stops{background:var(--hottint);border-radius:9px;padding:11px 14px;margin:0}",
    ".tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}.tab{padding:6px 14px;font-size:15px}.tab[aria-pressed=true]{background:var(--tint);border-color:var(--key);font-weight:600}",
    ".stage{overflow-x:auto;background:var(--paper);border-radius:10px;padding:8px}.stage svg{display:block;width:100%;min-width:500px;max-height:400px}.link{stroke:var(--line);stroke-width:3}.link.hot{stroke:var(--hot)}.link.bad{stroke:var(--bad);stroke-dasharray:7 6}",
    ".node{cursor:pointer;outline:none}.node rect{fill:var(--card);stroke:var(--line);stroke-width:2;transition:fill .2s,stroke .2s}.node:hover rect{stroke:var(--key)}.node:focus-visible rect{stroke:var(--hot);stroke-width:4}.node.here rect{fill:var(--tint);stroke:var(--key);stroke-width:3}.node.bad rect,.node.down rect{fill:var(--badtint);stroke:var(--bad);stroke-width:3}.node.down rect{stroke-dasharray:7 6}.node.idle rect{fill:var(--paper);stroke-dasharray:3 5}.node.idle text{opacity:.45}.node text{text-anchor:middle;fill:var(--ink)}.label{font-size:20px;font-weight:600}.node .sub{font-size:15.5px;fill:var(--soft)}",
    ".msg{pointer-events:none;transition:transform .85s cubic-bezier(.45,.05,.3,1)}.msg rect{fill:var(--hot);stroke:var(--card);stroke-width:2}.msg path{fill:none;stroke:var(--card);stroke-width:2.5}.msg.bad rect{fill:var(--bad)}",
    ".hint{margin:8px 0 12px}.info:empty{display:none}.info{border-left:3px solid var(--key);padding:2px 0 2px 14px;margin:0 0 16px}.info p{margin:0 0 4px}.split{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:22px}.split.even{grid-template-columns:repeat(2,minmax(0,1fr))}.split>.say:only-child,.split>.say:has(+.data:empty){grid-column:1/-1}.data:empty{display:none}.bar{display:flex;gap:10px;margin:12px 0 14px}.bar:empty{margin:0 0 14px}",
    ".row{display:flex;justify-content:space-between;gap:12px;padding:7px 10px;border-bottom:1px solid var(--line);font-size:15px}.row.fresh{background:var(--hottint)}code,pre{font:14px/1.45 ui-monospace,'Cascadia Code',Consolas,monospace}.row code{text-align:right;overflow-wrap:anywhere}pre{white-space:pre-wrap;background:var(--badtint);padding:14px;border-radius:9px}",
    ".gate{margin:0 0 18px}.gate label{display:block;font-weight:600;margin:0 0 8px}.slider{display:block;margin:0 0 16px}.slider span{display:flex;justify-content:space-between}.slider output{font-weight:600;font-variant-numeric:tabular-nums}input[type=range]{width:100%;accent-color:var(--key)}",
    ".out{margin:0 0 16px}.out p{display:flex;justify-content:space-between;align-items:end;gap:14px;margin:0 0 5px}.out b{white-space:nowrap}.out b{font-variant-numeric:tabular-nums}.track{position:relative;height:22px;background:var(--paper);border:1px solid var(--line);border-radius:6px}.fillbar{height:100%;background:var(--key);border-radius:5px;transition:width .2s}.over .fillbar{background:var(--bad)}.over b{color:var(--bad)}.track i{position:absolute;top:-4px;bottom:-4px;width:3px;background:var(--ink)}small{color:var(--soft)}.goals p{margin:0 0 4px}.won{color:var(--key);font-weight:600}details{margin-top:14px;color:var(--soft)}summary{cursor:pointer}",
    ".layer{border:2px solid var(--key);border-radius:12px;padding:12px;background:var(--card)}.layer>p{margin:0 0 8px;font-weight:600}.layer.here{background:var(--tint);border-color:var(--hot);border-width:3px}.layer.shut{border-style:dashed;border-color:var(--line);color:var(--soft);background:none}",
    ".scroll{overflow-x:auto;margin:0 0 20px}table{border-collapse:collapse;width:100%;min-width:460px}th,td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);vertical-align:top}thead th{color:var(--key)}tbody th{font-weight:500;color:var(--soft)}",
    ".sure{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0 0}.sure span{color:var(--soft);font-size:15px;margin-right:6px}.dot{width:42px;padding:8px 0}.dot[aria-pressed=true]{background:var(--key);color:var(--onkey);border-color:var(--key)}",
    ".park{background:var(--hottint);border-radius:14px;padding:18px;position:sticky;top:20px}.park label{font-weight:600}.park .note{font-size:14px;margin:2px 0 10px}.park input{background:var(--card)}.park ul{list-style:none;margin:0;padding:0;font-size:15px}.park li{display:flex;justify-content:space-between;align-items:start;gap:6px;border-top:1px solid var(--line);padding:6px 0;overflow-wrap:anywhere}.park li button{padding:0 6px}.report{font-size:14px;margin:12px 0 18px}.sources{font-size:14px;overflow-wrap:anywhere}.sources ul{margin:0;padding-left:18px}a{color:var(--key)}",
    "@media(max-width:860px){.cols{grid-template-columns:minmax(0,1fr)}.park{position:static}}@media(max-width:600px){.frame{padding:18px 14px 40px}.screen{padding:18px}h1{font-size:25px}h2{font-size:21px}.split,.split.even{grid-template-columns:minmax(0,1fr)}}",
    "@media(prefers-reduced-motion:reduce){*{transition:none!important}}"
  ].join("\n");

  root.Eklavya = { start: start, check: check };
})(typeof window !== "undefined" ? window : globalThis);
