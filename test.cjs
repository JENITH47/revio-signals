// Exercise the exact scripts shipped to the browser. Run with node test.cjs.
const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const { test } = require("node:test");
const context = vm.createContext({});
for (const name of ["model", "engine", "sample"]) {
  vm.runInContext(fs.readFileSync(__dirname + "/" + name + ".js", "utf8"), context);
}
const { sample, analyze, classify } = vm.runInContext("({sample, analyze, classify})", context);
const first = "Malviya Nagar";
const second = "Civil Lines";

test("match Python predictions, scores and routing on the test set", () => {
  const {cases} = require("./evaluation.json");
  assert.equal(cases.length, 50);
  for (const row of cases) {
    const pred = classify(row.text);
    assert.equal(pred.label, row.predicted);
    assert.equal(pred.route, row.route);
    assert.ok(Math.abs(pred.score - row.score) < 1e-10);
  }
});
test("low information and unsupported scripts go to a human", () => {
  for (const s of ["", "ok", "???", "बहुत देर लगी"]) assert.equal(classify(s).route, "Check");
});
test("distinct branch outcomes and sensitivity to threshold", () => {
  const [wait] = analyze(sample, first).signals;
  assert.ok(wait.alert && wait.topic === "Wait");
  assert.equal(wait.groups[0].length, 1);
  assert.equal(wait.groups[1].length, 5);
  assert.ok(!analyze(sample, first, 35).signals[0].alert);
  const [billing] = analyze(sample, second).signals;
  assert.ok(!billing.alert && billing.topic === "Billing");
  assert.ok(analyze(sample, second, 15).signals[0].alert);
});
test("one new complaint can move the second branch above threshold", () => {
  const rows = [...sample, [second, 1, 1, "The bank charged me twice"]];
  const result = analyze(rows, second);
  assert.equal(result.weeks[1].length, 13);
  assert.equal(result.signals[0].alert, true);
});
test("deduplicate per branch and week, preserve high ratings in denominator", () => {
  const duplicate = [first, 1, 1, "   WAITED  forty minutes for two sandwiches "];
  const high = [first, 1, 5, "Waited ages for tea"];
  const result = analyze([...sample, duplicate, high], first);
  assert.equal(result.signals[0].rates[1], 5 / 13);
});
test("small samples suppress alerts and invalid inputs fail", () => {
  const rows = sample.filter((r, i) => i > 2);
  assert.ok(!analyze(rows, first).signals.some(s => s.alert));
  assert.throws(() => analyze([[first, 0, 6, "hello"]], first), /Invalid review/);
  assert.ok(!analyze([], first).enough);
});
test("require three mentions even when two reach the rate threshold", () => {
  const rows = [];
  for (let week = 0; week <= 1; week++) {
    for (let i = 0; i < 10; i++) {
      rows.push([first, week, 5, "Good " + i]);
    }
  }
  for (let i = 10; i < 12; i++) rows[i] = [first, 1, 1, "Long wait time " + i];
  assert.equal(analyze(rows, first).signals[0].alert, false);
  rows[12] = [first, 1, 1, "Long wait time again"];
  assert.equal(analyze(rows, first, 30).signals[0].alert, true);
});
