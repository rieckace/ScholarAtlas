import test from "node:test";
import assert from "node:assert/strict";
import { extract } from "../app/extract.ts";
import { alerts, merge, match } from "../app/monitor.ts";
test("blocked pages and empty HTML yield no scholarships", () => {
  for (const html of ["", "<title>Access denied</title>"])
    assert.deepEqual(extract(18, html), []);
});
test("directory parser ignores unrelated degrees and off-site survey links", () => {
  const row = (path, level) =>
    '<tr><td><a href="' +
    path +
    '">Sample award</a></td><td>' +
    level +
    "</td></tr>";
  const html =
    row("/scholarships/one", "Master") +
    row("/scholarships/two", "Bachelor") +
    row("https://example.org/scholarships/no", "Master");
  const entries = extract(2, html);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].fund, "Check funding");
  assert.equal(entries[0].fee, "Check fee");
});
test("tuition waiver does not count as full funding", () => {
  assert.equal(
    match(
      { country: "Germany", fund: "Tuition waiver" },
      { countries: "Germany", fund: "Full funding" },
    ),
    false,
  );
});
test("a submitted application does not receive an application deadline reminder", () => {
  const item = { id: 1, date: "2027-01-08" };
  const data = { apps: { 1: { status: "Submitted" } }, p: { career: "Tech" } };
  assert.equal(alerts([item], data, "2027-01-01").length, 0);
});
test("deadline changes retain the earlier date", () => {
  const item = {
    id: 1,
    url: "https://example.org/award",
    country: "Japan",
    name: "Award",
    provider: "Example",
    date: "2027-02-05",
  };
  assert.equal(
    merge([item], [{ ...item, date: "2027-03-01" }], "2027-01-01")[0].was,
    item.date,
  );
});
