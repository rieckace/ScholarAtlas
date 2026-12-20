// @ts-nocheck
import { prefers } from "./places.ts";
export const day = (at = Date.now()) =>
  new Date(+new Date(at) + 19800000).toISOString().slice(0, 10);
export const days = (date, today = day()) =>
  /^20\d\d-\d\d-\d\d$/.test(date)
    ? (Date.parse(date) - Date.parse(today)) / 86400000
    : null;
export const expired = (x, t = day()) => days(x.date, t) < 0;
const normalize = (s = "") =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\d]+/gu, " ")
    .trim();
const identity = (x) =>
  normalize(x.provider) + " " + normalize(x.name.replace(/\b20\d\d\b/g, ""));
export function merge(old, updates, today = day()) {
  let rows = new Map(old.map((r) => [r.id, r])),
    names = new Map(),
    urls = new Map();
  function index(x) {
    names.set(identity(x), x.id);
    if ((!x.url.includes("#") && x.url !== x.source) || !x.id.includes("#"))
      urls.set(x.url.split("?utm_")[0].replace(/\/$/, ""), x.id);
  }
  old.forEach(index);
  for (let item of updates) {
    let id = rows.has(item.id)
      ? item.id
      : names.get(identity(item)) ||
        (!item.id.includes("#") &&
          urls.get(item.url.split("?utm_")[0].replace(/\/$/, ""))) ||
        item.id;
    const before = rows.get(id),
      changed =
        before && before.date !== item.date && days(item.date, today) !== null;
    const year = (x) => Number(x?.name?.match(/20\d\d/)?.[0] || 0);
    if (year(before) && year(item) && year(item) < year(before)) continue;
    const cycle =
      before &&
      ((changed && expired(before, today) && !expired(item, today)) ||
        (identity(before) === identity(item) && year(item) > year(before)));
    const next = {
      ...before,
      ...item,
      id,
      first: before?.first || today,
      last: today,
    };
    if (changed || cycle) {
      next.changed = today;
      next.was = before.date;
      next.kind = cycle ? "New cycle" : "Deadline updated";
    }
    if (
      before &&
      days(before.date, today) !== null &&
      days(item.date, today) === null &&
      !cycle
    ) {
      next.date = before.date;
      next.recheck = true;
    } else next.recheck = false;
    rows.set(id, next);
    index(next);
  }
  return [...rows.values()];
}
export function match(x, p, t = day()) {
  if (expired(x, t) || (p.until && days(x.date, p.until) > 0)) return false;
  if (p.fee === "0" && x.fee === "Paid admission") return false;
  if (
    p.fund === "Full funding" &&
    !["Full funding", "Check funding"].includes(x.fund)
  )
    return false;
  const country = prefers(x.country, p.countries);
  if (p.english === "English-medium degree" && x.lang === "Test required")
    return false;
  if (p.countries?.trim() && !country) return false;
  return !!(
    country ||
    x.career?.includes(p.career) ||
    (x.fund === p.fund && x.career === "Check subject list")
  );
}
export function alerts(items, data, today = day()) {
  const result = [];
  for (const x of items) {
    const a = data.apps[x.id] || {},
      tracked = a.saved || a.status;
    const relevant = data.ranked && match(x, data.p, today);
    if (!tracked && !relevant) continue;
    const active = ![
      "Rejected",
      "Enrolled",
      "Withdrawn",
      "Submitted",
      "Accepted",
      "Interview",
      "Waitlisted",
    ].includes(a.status);
    const add = (type, date, reason) =>
      result.push({
        type,
        date,
        reason,
        id: x.id,
        name: x.name,
        url: x.url,
        deadline: x.date,
        provider: x.provider,
      });
    if (x.changed && days(x.changed, today) >= -6)
      add(x.kind, x.changed, "Previously " + x.was);
    else if (x.first && days(x.first, today) >= -6 && relevant)
      add("New match", x.first, x.country + " · " + x.fund);
    if (!active) continue;
    for (const due of new Set([a.due, x.date])) {
      const left = days(due, today);
      if (left === null || left > 30 || left < -6) continue;
      const milestone = [30, 15, 7, 2, 0].filter((n) => left <= n).at(-1);
      const milestoneDay = day(Date.parse(due) - milestone * 86400000);
      add(
        left < 0
          ? "Deadline passed"
          : left === 0
            ? "Due today"
            : left + " days left",
        milestoneDay,
        (due === a.due ? "Personal target" : "Listed deadline") + " · " + due,
      );
    }
  }
  return result.sort((a, b) => b.date.localeCompare(a.date));
}
