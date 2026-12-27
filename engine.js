"use strict";

// Mirror train.py's preprocessing, raw term counts, smoothed IDF and L2 norm.
function classify(text) {
  const normalized = text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const counts = new Map();
  for (let size = 3; size <= 5; size++) {
    for (let i = 0; i <= normalized.length - size; i++) {
      const gram = normalized.slice(i, i + size);
      if (Object.hasOwn(model.features, gram)) {
        counts.set(gram, (counts.get(gram) || 0) + 1);
      }
    }
  }
  let squared = 0;
  const logits = model.labels.map(() => 0);
  for (const [gram, count] of counts) {
    const row = model.features[gram];
    const tfidf = count * row[0];
    squared += tfidf * tfidf;
    logits.forEach((_, i) => { logits[i] += tfidf * row[i + 1]; });
  }
  const norm = Math.sqrt(squared) || 1;
  const exp = logits.map((x, i) => Math.exp(x / norm + model.bias[i]));
  const total = exp.reduce((a, b) => a + b);
  const ranked = model.labels.map((label, i) => ({label, score: exp[i] / total}))
    .sort((a, b) => b.score - a.score);
  const [best, second] = ranked;
  const check = !squared || best.score < model.minScore || best.score - second.score < model.minGap;
  return {...best, route: check ? "Check" : best.label};
}

const actions = {
  Wait: ["Shift lead", "Compare order and pickup times during the busiest service. Check staffing before changing the rota."],
  Billing: ["Duty manager", "Match the reported discrepancies to receipts and payment logs before considering a refund."],
  Cleanliness: ["Floor lead", "Inspect the areas mentioned and check the last cleaning log with the floor team."],
  Staff: ["Branch manager", "Read the comments in context and ask the team about the shift before drawing conclusions."]
};

function analyze(rows, location, threshold = 20) {
  const seen = new Set();
  const weeks = [[], []];
  for (const [branch, week, stars, text] of rows) {
    if (branch !== location) continue;
    if (![0, 1].includes(week) || !Number.isInteger(stars) || stars < 1 || stars > 5 ||
        typeof text !== "string" || !text.trim()) throw new Error("Invalid review");
    const key = week + ":" + text.trim().toLowerCase().replace(/\s+/g, " ");
    if (seen.has(key)) continue;
    seen.add(key);
    const result = stars <= 3 ? classify(text) : {route: "High rating"};
    weeks[week].push({text, stars, ...result});
  }
  const enough = weeks.every(week => week.length >= 10);
  const signals = Object.keys(actions).map(topic => {
    const groups = weeks.map(week => week.filter(r => r.route === topic));
    const rates = groups.map((group, i) => group.length / (weeks[i].length || 1));
    const delta = 100 * (rates[1] - rates[0]);
    const alert = enough && groups[1].length >= 3 && delta + 1e-9 >= threshold;
    return {topic, groups, rates, delta, alert};
  }).sort((a, b) => Number(b.alert) - Number(a.alert) || b.delta - a.delta);
  return {weeks, enough, signals};
}
