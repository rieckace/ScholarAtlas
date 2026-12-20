// Destination index. Keep regional listings distinct from confirmed host countries.
const codes: Record<string, string> = {
  Europe:
    "AL AD AT BY BE BA BG HR CY CZ DK EE FI FR DE GR HU IS IE IT XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB VA TR GE AM AZ GI IM JE GG FO AX",
  Asia: "AF AM AZ BH BD BT BN KH CN CY GE IN ID IR IQ IL JP JO KZ KW KG LA LB MY MV MN MM NP KP OM PK PS PH QA RU SA SG KR LK SY TW TJ TH TL TR TM AE UZ VN YE HK MO",
  Africa:
    "DZ AO BJ BW BF BI CV CM CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW EH RE YT",
  "North America":
    "AG BS BB BZ CA CR CU DM DO SV GD GT HT HN JM MX NI PA KN LC VC TT US PR BM GL AW VG VI KY CW GP MQ",
  "South America": "AR BO BR CL CO EC GY PY PE SR UY VE GF FK",
  Oceania: "AU FJ KI MH FM NR NZ PW PG WS SB TO TV VU GU NC PF AS MP",
};
export const regions = Object.keys(codes);
export const normal = (s = "") =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\d]+/gu, " ")
    .trim();
const names = new Intl.DisplayNames(["en"], { type: "region" });
const aliases: Record<string, string> = {
  usa: "US",
  us: "US",
  "u s a": "US",
  "united states of america": "US",
  uk: "GB",
  "great britain": "GB",
  turkey: "TR",
  uae: "AE",
  "czech republic": "CZ",
  "south korea": "KR",
  vietnam: "VN",
  "new zealand": "NZ",
  holland: "NL",
  japan: "JP",
  deutschland: "DE",
};
const index = new Map<string, string[]>();
for (const [region, list] of Object.entries(codes)) {
  for (const code of list.split(" ")) {
    const key = normal(names.of(code));
    aliases[key] = code;
    index.set(code, [...(index.get(code) || []), region]);
  }
}
export const regionOf = (value: string) =>
  regions.find((r) => normal(r) === normal(value));
export function inPlace(country: string, query: string) {
  const term = normal(query),
    key = normal(country);
  if (!term) return true;
  if (term === key) return true;
  const code = aliases[key];
  if (!code) return false;
  return (
    aliases[term] === code || !!index.get(code)?.some((r) => normal(r) === term)
  );
}
export function prefers(country: string, choices = "") {
  return choices.split(",").some((q) => q.trim() && inPlace(country, q));
}
export function searchTerms(query: string) {
  const text = normal(query);
  // Prefer multi-word destinations, e.g. South Africa over Africa.
  const words = text.split(" ");
  for (let size = Math.min(5, words.length); size > 0; size--) {
    for (let i = 0; i + size <= words.length; i++) {
      const place = words.slice(i, i + size).join(" ");
      if (regionOf(place) || Object.hasOwn(aliases, place)) {
        words.splice(i, size);
        return {
          place: regionOf(place) || place,
          keywords: words.filter(
            (w) => !["in", "scholarships", "scholarship", "for"].includes(w),
          ),
        };
      }
    }
  }
  return { place: "", keywords: words };
}
export function matchesSearch(
  row: any,
  search: ReturnType<typeof searchTerms>,
) {
  if (!inPlace(row.country, search.place)) return false;
  if (!search.keywords.some(Boolean)) return true;
  const text = normal(
    [
      row.name,
      row.provider,
      row.country,
      row.career,
      row.coverage,
      row.degree,
      row.fund,
      row.lang,
      row.fee,
    ].join(" "),
  );
  return search.keywords.every((w) => text.includes(w));
}

// Keep profile suggestions and discovery on the same destination index.
export const profileCountries = Array.from(
  index.keys(),
  (code) => names.of(code) || code,
).sort((a, b) => a.localeCompare(b, "en"));
