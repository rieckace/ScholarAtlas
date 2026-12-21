// @ts-nocheck
import { getDb } from "../../../db";
import { watch } from "../../../db/schema";
import { eq } from "drizzle-orm";
import { sources } from "../../sources";

import { permitted } from "../../access";

import { merge, day, days } from "../../monitor";
const reply = (x, status = 200) =>
  Response.json(x, { status, headers: { "Cache-Control": "no-store" } });
const jobs = [
  ...sources.map((s) => ({ ...s, page: 0 })),
  ...Array.from({ length: 9 }, (_, i) => ({
    ...sources.find((s) => s.key === 18),
    page: i + 1,
  })),
];
export async function GET() {
  return reply(jobs.map(({ key, page }) => ({ key, page })));
}
const str = (x, n = 250) => (typeof x === "string" ? x.trim().slice(0, n) : "");
function award(r) {
  const url = new URL(r.url);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    !url.hostname.includes(".") ||
    !r.name ||
    !r.provider ||
    !r.country ||
    !r.coverage
  )
    throw Error();
  const evidence = r.more ? new URL(r.more) : null;
  if (
    evidence &&
    (evidence.protocol !== "https:" ||
      evidence.username ||
      evidence.password ||
      !evidence.hostname.includes("."))
  )
    throw Error();
  if (
    r.reviewedOn &&
    (!Number.isFinite(days(r.reviewedOn)) ||
      r.reviewedOn > day() ||
      new Date(r.reviewedOn).toISOString().slice(0, 10) !== r.reviewedOn)
  )
    throw Error();
  if (
    r.citizenships &&
    (!Array.isArray(r.citizenships) || r.citizenships.some((c) => !str(c, 80)))
  )
    throw Error();
  url.hash = "";
  for (const k of [...url.searchParams.keys()])
    if (/^utm_|^fbclid/.test(k)) url.searchParams.delete(k);
  return {
    id: "web:" + url.href,
    url: url.href,
    source: url.href,
    more: evidence?.href || null,
    reviewedOn: r.reviewedOn || null,
    citizenships: (r.citizenships || []).map((c) => str(c, 80)),
    name: str(r.name),
    provider: str(r.provider),
    country: str(r.country),
    degree: str(r.degree) || "Master’s",
    flag: "🌐",
    logo: "UNI",
    coverage: str(r.coverage, 550),
    fund: [
      "Full funding",
      "Partial funding",
      "Tuition waiver",
      "Tuition-free",
    ].includes(r.fund)
      ? r.fund
      : "Check funding",
    date: Number.isFinite(days(r.date)) ? r.date : "Check deadline",
    fee: ["No fee", "Paid admission", "Waiver possible"].includes(r.fee)
      ? r.fee
      : "Check fee",
    career: str(r.career) || "Check subject list",
    rules: str(r.rules, 450) || "Check the current award requirements.",
    taught: r.taught === true,
    lang: str(r.lang) || "Varies",
    next: "Check the latest intake on the official page.",
    extra: [],
    checked: new Date().toISOString(),
    research: true,
  };
}
export async function POST(req: Request) {
  if (req.headers.get("content-type") !== "application/json")
    return reply({}, 415);
  if (!permitted(req, "JOB")) return reply({}, 403);
  const db = getDb();
  const input = await req.json();
  const [current] = await db.select().from(watch).where(eq(watch.id, "latest"));
  const prior = current ? JSON.parse(current.body) : { items: [], reports: [] };
  const today = day();
  if (
    input.action !== "publish" ||
    !Array.isArray(input.reports) ||
    !Array.isArray(input.awards) ||
    input.awards.length > 35
  )
    return reply({}, 400);
  let awards = [];
  try {
    awards = input.awards.map(award);
  } catch {
    return reply({ problem: "Invalid award" }, 400);
  }
  const reports = [],
    updates = [];
  for (const j of jobs) {
    const r = input.reports.find((v) => v.key === j.key && v.page === j.page);
    let list = (r?.items || []).filter(
      (v) =>
        v.provider === j.provider &&
        v.name &&
        v.url.startsWith("https://") &&
        v.id.startsWith("web:"),
    );
    reports.push({
      url: j.url + (j.page ? "?page=" + j.page : ""),
      provider: j.provider + (j.page ? " · page " + (j.page + 1) : ""),
      count: list.length,
      problem: r?.problem || (!list.length ? "No results" : ""),
      warning: r?.warning,
      checked: r?.checked,
    });
    updates.push(...list);
  }
  const items = merge(prior.items, [...updates, ...awards], today);
  const batch = crypto.randomUUID();
  const body = JSON.stringify({
    items,
    reports,
    checked: new Date().toISOString(),
    batch,
  });
  if (new TextEncoder().encode(body).length > 1850000)
    return reply({ problem: "History capacity reached" }, 413);
  await db
    .insert(watch)
    .values({ id: "latest", body })
    .onConflictDoUpdate({ target: watch.id, set: { body } });
  return reply({
    batch,
    day: today,
    checked: updates.length,
    worldwide: awards.length,
    unique: items.length,
    failed: reports.filter((r) => r.problem).map((r) => r.provider),
  });
}
