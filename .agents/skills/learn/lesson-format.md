# Lesson format

You write only the content. `page/lesson.js` draws the page. Two complete lessons to copy from: `ROOT/examples/how-an-mcp-tool-call-works.html` (flow, compare, recall) and `ROOT/examples/why-a-queue-fills-up.html` (simulate, layers, predict). They also contain the packed engine, so print only their content with `node page/lesson.js --show <file>`.

## The file

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Lesson title</title>
</head>
<body>
<p>The lesson did not load. Keep this file inside the Eklavya folder and open it again.</p>
<script src="../../../.agents/skills/learn/page/lesson.js"></script>
<script>
Eklavya.start({
  topic: "...",
  title: "...",
  goal: "...",            // finishes the sentence "After this you can: ..."
  sources: ["https://..."],
  steps: [ /* below */ ]
});
</script>
</body>
</html>
```

## The order

`guess` first, `teach` last, 5 to 7 steps, one idea per lesson. A good default:

`guess` → `idea` → one visual → `predict` or `recall` → `teach`

## Steps

**guess** and **predict**: questions with one right option. The page shuffles the options and stays silent until the last answer.

```js
{ type: "guess", questions: [
  { q: "...", options: [{ t: "..." }, { t: "...", ok: true }, { t: "..." }], why: "..." }
] }
```

**idea**: one idea in 60 words or fewer, matched to what the learner knows.

```js
{ type: "idea", title: "...", text: "...",
  match: [{ yours: "something from learner.md", new: "its twin in the new idea" }],
  stops: "..." }          // finishes "Where this stops being true: ..."
```

**flow**: a map the learner sends a message through. Place nodes on a grid of up to 4 columns. Label up to 15 letters, `sub` up to 21.

```js
{ type: "flow", title: "...",
  nodes: [{ id: "a", label: "...", sub: "...", col: 1, row: 1, does: "...", without: "..." }],
  links: [["a", "b"]],
  runs: [
    { name: "Everything works", hops: [
      { from: "a", to: "b", say: "35 words or fewer", data: { field: "value" } }
    ] },
    { name: "One thing breaks", down: ["b"],     // optional: parts that are switched off in this run
      ask: { q: "What happens?", options: [{ t: "...", ok: true }, { t: "..." }], why: "..." },
      hops: [ { from: "a", to: "b", say: "...", fail: true, data: { field: "value" } } ] }
  ] }
```

Give every flow at least two runs: one that works and one that breaks. A node that a run does not use is faded in that run, so you can add an attacker or a backup system for one run only. Keep `data` keys the same between hops, so the page can highlight what changed. Each run needs at least two hops.

**simulate**: sliders and results. Formulas are plain JavaScript using the input ids.

```js
{ type: "simulate", title: "...", ask: "What do you predict?",
  inputs: [{ id: "A", label: "...", unit: "...", min: 0, max: 10, step: 1, value: 5 }],
  outputs: [{ label: "...", unit: "...", formula: "A * 2", max: 20, limit: 15, limitLabel: "...", decimals: 0 }],
  challenges: [{ say: "Break it", goal: "A * 2 > 15" }],
  why: [{ when: "A * 2 > 15", say: "..." }, { when: "true", say: "..." }],   // first match is shown
  worked: "One example worked out by hand",
  leavesOut: "..." }
```

Every challenge must be reachable with the sliders, and none should be solved at the start.

**layers**: parts inside parts, from the outside in. The learner answers before each layer opens.

```js
{ type: "layers", title: "...", layers: [
  { name: "...", does: "...", connects: "...", ask: "What breaks if you remove it?", breaks: "..." }
] }
```

**compare**: options side by side, then cases to sort.

```js
{ type: "compare", title: "...", columns: ["A", "B"],
  rows: [{ label: "...", values: ["...", "..."] }],
  cases: [{ q: "...", answer: "A", why: "..." }] }
```

**recall**: written answers from memory, with a 1 to 5 confidence. The learner marks themselves.

```js
{ type: "recall", questions: [{ q: "...", answer: "..." }] }
```

**teach**: the learner explains it. This goes into the report.

```js
{ type: "teach", ask: "Explain to a friend ..." }
```

## Writing it well

- Use real situations from the learner's work, with real-looking values.
- Make wrong options believable: the mistake a sensible person would make. Keep all options about the same length, so the right one does not stand out.
- Do not give away a later answer in an earlier step. For a small idea, use one or two guesses and leave out `predict`.
- Text inside the script cannot contain a closing script tag. Write it as `<\/script>`.
