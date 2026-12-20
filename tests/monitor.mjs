import { merge, alerts, expired, day, match } from "../app/monitor.ts";
import assert from "node:assert/strict";
const today = "2026-12-19";
const a = {
  id: "1",
  url: "https://example.org/a",
  name: "Masters 2026",
  country: "Germany",
  provider: "Uni",
  fund: "Full funding",
  career: "Tech",
  date: "2026-12-18",
};
const data = {
  apps: { 1: { saved: true } },
  p: { countries: "Germany", career: "Tech" },
};
const m = merge([], [a, { ...a, id: "2", url: "https://other.org/a" }], today);
assert.equal(m.length, 1);
assert(expired(m[0], today));
const n = merge(
  m,
  [{ ...a, id: "3", name: "Masters 2027", date: "2027-01-18" }],
  today,
);
assert.equal(n.length, 1);
assert.equal(n[0].kind, "New cycle");
assert(match(n[0], data.p, today));
assert.equal(merge(n, [], today).length, 1);
for (const offset of [30, 15, 7, 2, 0]) {
  const d = day(Date.parse(n[0].date) - offset * 86400000);
  assert(
    alerts(n, data, d).some(
      (x) => x.date === d && x.reason.includes("Listed deadline"),
    ),
  );
}
assert.equal(day(Date.parse("2026-12-18T19:00:00Z")), today);
assert.equal(
  merge(n, [{ ...a, date: "Check deadline" }], today)[0].date,
  "2027-01-18",
);
console.log(
  "Passed cycle, deduplication, expiry, missing source, profile, time zone and reminder tests.",
);
