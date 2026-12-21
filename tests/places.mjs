import test from "node:test";
import assert from "node:assert/strict";
import { inPlace, searchTerms, matchesSearch, prefers } from "../app/places.ts";
import { match, merge } from "../app/monitor.ts";
import { extract } from "../app/extract.ts";
test("regional and country searches distinguish host countries from regional programmes", () => {
  for (const [country, region] of Object.entries({
    Japan: "Asia",
    Germany: "Europe",
    Brazil: "South America",
    Canada: "North America",
    Egypt: "Africa",
    "New Zealand": "Oceania",
  }))
    assert(inPlace(country, region));
  assert(inPlace("Europe", "Europe"));
  assert(!inPlace("Europe", "Germany"));
  assert(inPlace("United States", "usa"));
  assert(inPlace("Türkiye", "Turkey"));
  assert(!inPlace("South Africa", "South America"));
  assert(prefers("Japan", "Europe, Japan"));
});
test("location and search terms work together in either order", () => {
  const item = { country: "Japan", name: "MSc in Sustainability" };
  for (const q of [
    "Japan",
    "JAPAN sustainability",
    "Sustainability in Asia",
    "scholarships in Japan",
  ])
    assert(matchesSearch(item, searchTerms(q)));
  assert(!matchesSearch(item, searchTerms("Europe")));
  assert(!matchesSearch(item, searchTerms("Japan economics")));
  assert(
    matchesSearch({ country: "South Africa" }, searchTerms("South Africa")),
  );
  assert(!matchesSearch({ country: "Egypt" }, searchTerms("South Africa")));
});
test("matching is independent from destination visibility", () => {
  const profile = {
    countries: "Europe",
    fee: "0",
    fund: "Full funding",
    career: "Tech",
  };
  const item = {
    country: "Japan",
    name: "Computer science",
    career: "Tech",
    fund: "Full funding",
    date: "2027-05-01",
  };
  assert(!match(item, profile, "2027-01-01"));
  assert(matchesSearch(item, searchTerms("Japan")));
  profile.countries = "Asia";
  assert(match(item, profile, "2027-01-01"));
  assert(!match({ ...item, fee: "Paid admission" }, profile, "2027-01-01"));
  assert(!match(item, profile, "2027-05-02"));
});
test("additional sources require evidence and maintain different awards on the same page", () => {
  for (let key = 41; key <= 46; key++)
    assert.deepEqual(extract(key, "<title>General admissions</title>"), []);
  const page =
    "<title>MSc Scholarships</title>MSc in Sustainability" +
    ["Sample", "Test"]
      .map(
        (s) =>
          '<h2><a id="' +
          s +
          '"></a>' +
          s +
          " Scholarship</h2><h3>Coverage</h3>Tuition assistance<h3>Eligibility Requirements</h3>",
      )
      .join("");
  const first = extract(42, page);
  assert.equal(first.length, 2);
  assert.equal(merge(first, extract(42, page)).length, 2);
  assert(
    first.every((r) => r.fund === "Check funding" && r.fee === "Check fee"),
  );
});

import { profileFit, alerts } from "../app/monitor.ts";
import { readFileSync } from "node:fs";
const reviewed = JSON.parse(readFileSync("scripts/reviewed.json", "utf8"));
const japan = reviewed.find((x) => x.provider === "Kumamoto University");
const today = "2026-12-21";
const tech = {
  career: "Tech",
  countries: "Asia",
  fee: "0",
  fund: "Full funding",
  english: "English-medium degree",
  nationality: "Nepal",
};
test("citizenship restrictions affect suggestions, never discovery or tracked reminders", () => {
  const item = { ...japan, id: "jp", first: today };
  assert(matchesSearch(item, searchTerms("Japan computer science")));
  assert(!match(item, tech, today));
  assert(!match(item, { ...tech, nationality: "" }, today));
  assert(match(item, { ...tech, nationality: " India " }, today));
  assert(
    !match(item, { ...tech, nationality: "India", career: "Business" }, today),
  );
  const user = { ranked: true, p: tech, apps: {} };
  assert.deepEqual(alerts([item], user, today), []);
  assert(
    alerts(
      [item],
      { ...user, apps: { jp: { saved: true } } },
      "2027-01-07",
    ).some((x) => x.type === "7 days left"),
  );
});
test("an unrelated field or unknown subject cannot match on country alone", () => {
  for (const career of ["Business", "Check subject list", ""]) {
    const item = { country: "Japan", career };
    assert(!match(item, tech, today));
    assert(matchesSearch(item, searchTerms("Asia")));
  }
});
test("conditional fee and English exemptions are explained without promising eligibility", () => {
  const item = reviewed.find((x) => x.provider === "MBZUAI");
  const fit = profileFit(item, tech, today);
  assert(fit.suggested);
  assert(fit.checks.includes("Check fee waiver"));
  assert(fit.checks.includes("Confirm English waiver"));
  assert(!match({ ...item, lang: "Test required" }, tech, today));
  assert(!match(item, { ...tech, until: "2027-01-01" }, today));
  assert(!match(item, tech, "2027-03-01"));
});
