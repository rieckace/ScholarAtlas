import { sources, extraPages } from "./sources.ts";
const codes: Record<string, string> = {
  amp: "&",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  rsquo: "’",
  lsquo: "‘",
  euro: "€",
  pound: "£",
  lt: "<",
  gt: ">",
};
const clean = (s = "") =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, x) =>
      x[0] === "#"
        ? String.fromCodePoint(
            Math.min(1114111, Number(x.slice(1).replace(/^x/i, "0x")) || 32),
          )
        : codes[x] || m,
    )
    .replace(/\s+/g, " ")
    .trim();
function link(block: string, base: string, foreign = false) {
  const m = block.match(
    /<a\s[^>]*?href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i,
  );
  if (!m) return;
  try {
    const u = new URL(m[1].replace(/&amp;/g, "&"), base);
    if (
      u.protocol !== "https:" ||
      u.username ||
      u.password ||
      (!foreign && u.host !== new URL(base).host)
    )
      return;
    return { url: u.href, name: clean(m[2]) };
  } catch {
    return;
  }
}
function iso(s = "") {
  let d = s.match(
    /(?:\d{1,2} [a-z]+ 20\d\d|[a-z]+ \d{1,2}(?:st|nd|rd|th)?,? 20\d\d)/i,
  )?.[0];
  if (!d) return "";
  let n = Date.parse(d.replace(/(\d)(st|nd|rd|th)\b/, "$1") + " UTC");
  return Number.isFinite(n) ? new Date(n).toISOString().slice(0, 10) : "";
}
export function extract(
  key: number,
  raw: string,
  aux: Record<number, string> = {},
  page = 0,
) {
  const source = sources.find((x) => x.key === key)!;
  const { provider, country, flag } = source;
  const url = source.url + (page ? "?page=" + page : "");
  const html = raw.replace(
    /<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,
    "",
  );
  const t = clean(html),
    title = clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]).split(
      / [|–] |｜/,
    )[0];
  const heads = Array.from(
    html.matchAll(/<h[1-5]\b[^>]*>([\s\S]*?)<\/h[1-5]>/gi),
    (m) => clean(m[1]),
  );
  const tr = Array.from(
    html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi),
    (m) => m[1],
  );
  const lines = Array.from(
    html.matchAll(/<(p|li|td)\b[^>]*>([\s\S]*?)<\/\1>/gi),
    (m) => clean(m[2]),
  ).filter((x) => x.length < 1100);
  const quote = (re: RegExp) =>
    lines.find((x) => re.test(x))?.slice(0, 240) || "";
  const get = (k: number) => clean(aux[k]);
  const feeRule = /cannot charge student application fees/i.test(get(37));
  const result: any[] = [];
  function add(name: string | undefined, coverage: string, opts: any = {}) {
    if (!name || name.length < 4 || name.length > 245 || !coverage) return;
    const target = opts.url || url;
    const id = "web:" + (opts.identity || target);
    if (result.some((r) => r.id === id)) return;
    const area = name + " " + coverage;
    let career =
      [
        /techno|machine learning|artificial intelligence|computer|data |digital|software|informatics|computing|cyber|robotic|imaging/i.test(
          area,
        ) && "Tech",
        /engineer|energy|material|electric|robotic/i.test(area) &&
          "Engineering",
        /research|scien|physics|biology|chemistry/i.test(area) && "Research",
        /business|econom|financ|management/i.test(name) && "Business",
        /law|policy|politic/i.test(name) && "Policy",
      ]
        .filter(Boolean)
        .join(", ") || "Check subject list";
    result.push({
      id,
      provider,
      country,
      flag,
      name,
      logo:
        key === 18
          ? "EU"
          : key === 12
            ? "JP"
            : key === 11
              ? "KAUST"
              : key === 25
                ? "ETH"
                : key === 13
                  ? "TR"
                  : key === 14
                    ? "HU"
                    : key === 24
                      ? "MC"
                      : "UNI",
      url: target,
      source: url,
      coverage: coverage.slice(0, 480),
      career,
      degree: "Master’s",
      fund: "Check funding",
      lang: "Varies",
      fee: "Check fee",
      date: "Check deadline",
      rules:
        "Confirm eligible countries, academic prerequisites and English evidence on the official page.",
      next:
        "Check the current intake and application rules with " + provider + ".",
      extra: [],
      ...opts,
      checked: new Date().toISOString(),
    });
  }
  if (
    key === 41 &&
    /Monbukagakusho Honors Scholarship/i.test(title) &&
    /graduate\/undergraduate level/i.test(t)
  ) {
    const stipend = t.match(
      /Graduate\/undergraduate level\s*:\s*([\d,]+ yen per month)/i,
    );
    if (stipend)
      add(
        title,
        "Graduate stipend of " +
          stipend[1] +
          ". Confirm nomination and enrolment conditions with the institution.",
        { fund: "Partial funding", logo: "JP" },
      );
  } else if (
    key === 42 &&
    /MSc Scholarships/i.test(title) &&
    /MSc in Sustainability/i.test(t)
  ) {
    for (const section of html.split(/<h2\b[^>]*>/i).slice(1)) {
      const [heading, body] = section.split(/<\/h2>/i);
      const name = clean(heading),
        anchor = heading.match(/id=["']([\w-]+)["']/i)?.[1];
      if (!anchor || !body || !/scholarship/i.test(name)) continue;
      const coverage = clean(
        body.split(/Eligibility Requirements/i)[0],
      ).replace(/^.*?Coverage\s*/i, "");
      if (!/tuition|allowance|stipend|funding/i.test(coverage)) continue;
      const full =
        /full (?:cost of )?tuition/i.test(coverage) &&
        /(?:living|subsistence|monthly) allowance/i.test(coverage);
      add(
        name + " · MSc in Sustainability",
        coverage.length > 350
          ? coverage.slice(0, 346).replace(/\s+\S*$/, "") + "…"
          : coverage,
        {
          url: url + "#" + anchor,
          degree: "MSc",
          logo: "JP",
          fund: full ? "Full funding" : "Check funding",
          rules:
            "Check the nationality, previous degree and financial need rules for this specific award on the UNU page.",
        },
      );
    }
  } else if (
    key === 43 &&
    /Knight-Hennessy/i.test(t) &&
    /cover tuition and associated fees/i.test(t) &&
    /stipend for living/i.test(t) &&
    /MA, MBA/i.test(t)
  ) {
    add(
      "Knight-Hennessy Scholars",
      "Tuition and associated fees plus a living and academic stipend. Check the funding period for the selected Stanford degree.",
      {
        fund: "Full funding",
        rules:
          "Check both Stanford graduate admission and the separate Knight-Hennessy application.",
      },
    );
  } else if (
    key === 44 &&
    /International Graduate Fellowships/i.test(title) &&
    /master.s degree/i.test(t) &&
    /tuition fees, for a maximum of nine credits/i.test(t) &&
    /stipend/i.test(t)
  ) {
    add(
      title,
      "Tuition for up to nine credits per semester and a stipend. Check the credit cap and renewal requirements before budgeting.",
    );
  } else if (
    key === 45 &&
    /PEC-PG/i.test(title) &&
    /Mestrado Pleno/i.test(t) &&
    /Mensalidade/i.test(t) &&
    /seguro saúde/i.test(t)
  ) {
    add(
      "PEC-PG · Master's study in Brazil",
      "Monthly grant and health insurance assistance. Check the Portuguese call for eligible countries and the latest application period.",
      {
        rules:
          "Confirm the Mestrado Pleno call, language requirements and participating institutions with CAPES.",
      },
    );
  } else if (
    key === 46 &&
    /Mastercard Foundation Scholars Program/i.test(title) &&
    /coursework master.s programme/i.test(t) &&
    /research only/i.test(t)
  ) {
    add(
      "Mastercard Foundation Scholars Program at UCT",
      "Scholarship for eligible taught programmes. Confirm the current award package and intake.",
      {
        rules:
          "Check eligibility for African applicants and the selected programme. Research-only master’s degrees are excluded.",
      },
    );
  } else if (key === 18) {
    for (const m of html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/gi)) {
      const ref = m[1].match(
        /https:\/\/erasmus-plus\.ec\.europa\.eu\/projects\/search\/details\/[\w-]+/,
      )?.[0];
      const a = link(m[1].split("ecl-content-block__title").pop()!, url, true);
      if (!ref || !a) continue;
      add(
        a.name,
        "Listed by the EU. Confirm that this consortium still offers funded places for the intended intake.",
        {
          url: a.url,
          identity: ref,
          more: ref,
          degree: "Joint master’s",
          fee: feeRule ? "No fee" : "Check fee",
          policy: feeRule ? extraPages[37] : null,
          rules:
            "The EU directory includes courses whose funding may have ended. The fee rule applies to funded EMJM projects. Verify the program site against the EU project record before sending documents.",
        },
      );
    }
  } else if (key === 2) {
    for (const row of tr) {
      const a = link(row, url);
      if (
        !a ||
        !a.url.includes("/scholarships/") ||
        !/master/i.test(clean(row))
      )
        continue;
      const detail = a.url === extraPages[40] ? get(40) : "";
      const full =
        /full scholarships.{0,90}tuition fee waiver and monthly stipend/i.test(
          detail,
        );
      const date = iso(
        detail.match(
          /Application deadline Applications are open from .{1,55}?until (.{1,26})/i,
        )?.[1],
      );
      add(
        a.name,
        full
          ? "Tuition waiver and monthly stipend. Check participating master’s programs."
          : clean(row).slice(0, 240),
        {
          url: a.url,
          ...(full ? { fund: "Full funding" } : {}),
          ...(date ? { date } : {}),
        },
      );
    }
  } else if (key === 19) {
    for (const m of html.matchAll(
      /<h[34][^>]*>([\s\S]*?)<\/h[34]>\s*<p[^>]*>([\s\S]*?)<\/p>/gi,
    )) {
      const a = link(m[1], url),
        text = clean(m[2]);
      if (
        a?.url.includes("/find-a-scholarship/") &&
        /master/i.test(text + a.name)
      )
        add(a.name, text, {
          url: a.url,
          ...(/up to|credit|towards|contribution|assist|\$[\d,]+ Award/i.test(
            text,
          )
            ? { fund: "Partial funding" }
            : {}),
        });
    }
  } else if (key === 35) {
    for (const row of tr) {
      const a = link(row, url),
        info = clean(row);
      if (
        a?.url.includes("/scholarships/") &&
        /master.{0,8}by research/i.test(info) &&
        !/permanent resident|domestic only/i.test(info)
      )
        add(a.name, info.slice(a.name.length).trim(), {
          url: a.url,
          degree: "Research master’s",
        });
    }
  } else if (key === 0) {
    for (const m of html.matchAll(
      /<span[^>]+class="[^"]*__title"[^>]*>([^<]*waiver scholarship[^<]*master[^<]*)<\/span>/gi,
    )) {
      const name = clean(m[1]);
      add(
        name,
        "Tuition waiver for qualifying students. Check the semester and financial or academic requirements. Living costs are separate.",
        { fund: "Tuition waiver", identity: url + "#" + name },
      );
    }
  } else if (key === 14) {
    for (const m of html.matchAll(
      /href="(https:\/\/stipendiumhungaricum\.hu\/news\/apply-for-the-20[\w-]+\/)"/gi,
    )) {
      const name = m[1]
        .split("/")
        .at(-2)!
        .replace(/^apply-for-the-/, "")
        .replace(/-/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
      add(
        name,
        "Official call announcement. Check the master’s track, sending partner, stipend and living-cost gap.",
        { url: m[1] },
      );
    }
  } else if (key === 9 && /masters by research/i.test(t)) {
    add(
      heads.find((n) => /research scholarship/i.test(n)),
      quote(/fortnightly stipend/i),
      {
        degree: "Research master’s",
        ...(/full fee offset/i.test(t) && /stipend and fee offset/i.test(t)
          ? {
              fund: "Full funding",
              rules:
                "Only the combined stipend and fee offset package counts as full funding. Verify your award category.",
            }
          : {}),
      },
    );
  } else if (key === 10) {
    const dates = [
      iso(get(38).match(/Application Deadline:\s*(.{1,32})/i)?.[1]),
      iso(
        get(30).match(
          /Deadline for the grant application period\s*(.{1,30})/i,
        )?.[1],
      ),
    ]
      .filter(Boolean)
      .sort();
    const name = heads.find((n) => /full .+ scholarship/i.test(n));
    if (/Full coverage of tuition fees/i.test(t) && /monthly grant/i.test(t))
      add(
        name,
        quote(/monthly grant/i).replaceAll("**", "") +
          " Includes tuition and insurance.",
        {
          degree: "Joint master’s",
          fund: "Full funding",
          career: "Tech, Research",
          date: dates[0] || "Check deadline",
          fee: feeRule ? "No fee" : "Check fee",
          policy: feeRule ? extraPages[37] : null,
          more: extraPages[30],
          announcement: aux[38] ? extraPages[38] : null,
          lang: /IELTS.+TOEFL/i.test(get(30))
            ? "IELTS or alternative"
            : "Varies",
          rules:
            (dates.length === 2 && dates[0] !== dates[1]
              ? "Conflicting dates (" +
                dates.join(" and ") +
                "). Use the earlier date for planning. "
              : "") +
            "Check the admission manual for English proof and prerequisite credits.",
          extra: [5, 9, 11],
        },
      );
  } else if (key === 11 && /M\.S\. students/i.test(t)) {
    const date = iso(
      get(31)
        .match(/Round \d application deadline (.{1,28})/gi)
        ?.at(-1),
    );
    add(
      t.match(/KAUST Fellowship/i)?.[0],
      quote(/monthly stipend/i) + " " + quote(/relocation support/i),
      {
        degree: "MSc",
        ...(/full tuition/i.test(t) && /monthly stipend/i.test(t)
          ? { fund: "Full funding" }
          : {}),
        more: extraPages[31],
        date: date || "Check deadline",
        rules:
          "Confirm the tentative admission round for MS entry, prerequisite subjects and accepted English tests.",
        extra: [5],
      },
    );
  } else if (key === 12 && /research students/i.test(t)) {
    add(
      heads.find((n) => /MEXT scholarship/i.test(n)),
      "Research-student route. Review the current embassy guidelines for award value and degree progression.",
      {
        degree: "Research master’s",
        extra: [5, 8, 11],
        date: "Embassy schedule",
      },
    );
  } else if (key === 13 && /master/i.test(t)) {
    const free = /online application system, free of charge/i.test(get(39));
    const n = heads.find((n) => /full.time scholarships/i.test(n));
    if (n)
      add(title + " · " + n, quote(/Monthly Stipend.*Master/i), {
        fee: free ? "No fee" : "Check fee",
        policy: free ? extraPages[39] : null,
        ...(/tuition fee/i.test(t) &&
        /monthly stipend/i.test(t) &&
        /accommodation/i.test(t)
          ? { fund: "Full funding" }
          : {}),
      });
  } else if (key === 24 && /full scholarship for your master/i.test(t)) {
    add(title, quote(/full scholarship for your master/i), {
      fund: "Full funding",
      extra: [5, 11],
    });
  } else if (key === 25 && /master/i.test(t)) {
    add(
      heads.find((n) => /Excellence Scholarship/i.test(n)),
      quote(/covering living and study expenses/i),
      {
        ...(/full study and living costs/i.test(t)
          ? { fund: "Full funding" }
          : {}),
        extra: [5, 8],
      },
    );
  } else if ((key === 26 || key === 27) && /computer science/i.test(title)) {
    const moi =
      /language of instruction during your prior university education/i.test(t);
    const no =
      /MOI .{0,55}cannot be accepted|MOI .{0,55}cannnot be accepted/i.test(t);
    add(
      provider + " · " + title.split(" - ")[0],
      quote(/no tuition fees/i) ||
        "University admissions page. Confirm tuition, semester charges and living costs separately.",
      {
        degree: "MSc",
        fund: /no tuition fees/i.test(t) ? "Tuition-free" : "Check funding",
        lang: moi ? "MOI accepted" : no ? "Test required" : "Varies",
        rules:
          quote(/language of instruction during your prior|MOI \(Medium/i) ||
          "Verify English requirements and prerequisites.",
        taught:
          /entirely in either language|language of instruction.{0,15}english/i.test(
            t,
          ),
        extra: [9],
      },
    );
  } else if (key === 36 && /master/i.test(t)) {
    add(title, quote(/monthly allowance of SEK/i), {
      ...(/full tuition fee coverage/i.test(t) ? { fund: "Full funding" } : {}),
      fee: /paid the application fee/i.test(t) ? "Paid admission" : "Check fee",
      rules:
        "Restricted to listed citizenships. Verify the country list, employment and leadership requirements before applying.",
    });
  } else if (key === 34) {
    add(
      heads.find((n) => /study scholarships for STEM/i.test(n)),
      quote(/monthly scholarship payments/i),
    );
  }
  return result;
}
