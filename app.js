"use strict";

const byId = id => document.getElementById(id);
let rows = [...sample];
let selected;

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

const points = n => (n > 0 ? "+" : "") + n.toFixed(1) + " pp";

function render() {
  const threshold = Number(byId("threshold").value);
  const {weeks, signals, enough} = analyze(rows, byId("branch").value, threshold);
  const [before, current] = weeks;
  const focus = signals.find(s => s.topic === selected) || signals[0];
  byId("volume").textContent = before.length + current.length + " reviews";
  byId("amount").textContent = threshold + " pp";
  byId("chart").replaceChildren();
  for (const signal of signals) {
    const button = element("button", "", "metric");
    button.setAttribute("aria-pressed", signal === focus);
    const track = element("span", "", "track");
    for (const rate of signal.rates) {
      const bar = element("i", "");
      bar.style.width = rate * 100 + "%";
      track.append(bar);
    }
    const rates = signal.rates.map(rate => (rate * 100).toFixed(1) + "%");
    button.title = rates.join(" to ");
    button.setAttribute("aria-label", signal.topic + " " + button.title + (signal.alert ? " alert" : ""));
    button.append(element("span", signal.topic + (signal.alert ? " •" : "")), track,
                  element("span", rates[1]), element("span", points(signal.delta)));
    button.onclick = () => {
      selected = signal.topic;
      byId("filter").value = "topic";
      render();
      document.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    };
    byId("chart").append(button);
  }
  const [old, now] = focus.groups;
  byId("status").textContent = !enough ? "Insufficient data" : focus.alert ? "Flagged for review" : "Below alert criteria";
  byId("headline").textContent = focus.topic === "Wait" ? "Wait times" : focus.topic;
  byId("change").textContent = points(focus.delta);
  byId("explain").textContent = now.length + " of " + current.length + " reviews this week, versus " +
    old.length + " of " + before.length + " the previous week.";
  const [owner, action] = actions[focus.topic];
  byId("owner").textContent = (focus.alert ? "Suggested owner" : "Monitor with") + " / " + owner;
  byId("action").textContent = focus.alert ? action : "No alert for this issue. Keep reviewing new comments and check again next week.";

  const filter = byId("filter").value;
  const visible = filter === "all" ? current : filter === "topic" ? now : current.filter(r => r.route === "Check");
  byId("evidence").textContent = (filter === "topic" ? focus.topic + " reviews" : "Reviews") + " (" + visible.length + ")";
  const list = byId("reviews");
  list.replaceChildren();
  if (!visible.length) list.append(element("p", "No matching reviews this week."));
  for (const review of [...visible].reverse()) {
    const item = element("div", "", "review");
    const score = review.score ? " · score " + review.score.toFixed(2) : "";
    item.append(element("small", review.stars + " ★ · " + review.route + score), element("div", review.text));
    list.append(item);
  }
}

byId("trial").onsubmit = event => {
  event.preventDefault();
  const text = byId("comment").value.trim();
  const stars = Number(byId("stars").value);
  const branch = byId("branch").value;
  const message = byId("message");
  if (!text) {
    message.textContent = "Enter some review text.";
    return;
  }
  const previous = analyze(rows, branch).weeks[1].length;
  const next = [...rows, [branch, 1, stars, text]];
  const current = analyze(next, branch).weeks[1];
  if (previous === current.length) {
    message.textContent = "Duplicate review. Counts are unchanged.";
    return;
  }
  rows = next;
  const {route, score} = current.at(-1);
  selected = Object.hasOwn(actions, route) ? route : undefined;
  byId("filter").value = selected ? "topic" : "all";
  message.textContent = "Added to " + branch + " · " + route + (score ? " · score " + score.toFixed(2) : "");
  render();
};

byId("branch").onchange = () => {
  selected = undefined;
  byId("filter").value = "topic";
  byId("message").textContent = "";
  render();
};
byId("reset").onclick = () => {
  rows = [...sample];
  byId("trial").reset();
  byId("branch").selectedIndex = 0;
  byId("threshold").value = 20;
  byId("branch").onchange();
};
byId("threshold").oninput = render;
byId("filter").onchange = render;
render();
