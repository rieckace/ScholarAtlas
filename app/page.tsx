// @ts-nocheck
import React, { useState, useEffect, useRef } from "react";
import {
  Compass,
  Bookmark,
  FolderOpen,
  Files,
  Search,
  ChevronDown,
  SlidersHorizontal,
  LayoutGrid,
  List,
  CalendarDays,
  Languages,
  Wallet,
  GraduationCap,
  Scale,
  X,
  Check,
  Plus,
  Landmark,
  Globe,
  ArrowDownUp,
  UserRound,
  BookOpen,
  BriefcaseBusiness,
  MapPin,
  School,
  ClipboardList,
} from "lucide-react";
import { sources } from "./sources";
import { watchLaunch } from "./mobile";
import { Smartphone, RefreshCw, Radio, ShieldCheck } from "lucide-react";
import { docs } from "./catalog";
const tabs = ["Discover", "Saved", "Applications", "Documents"],
  icons = [Compass, Bookmark, FolderOpen, Files];
const options = [
  "Saved",
  "Preparing",
  "Submitted",
  "Interview",
  "Waitlisted",
  "Accepted",
  "Rejected",
  "Withdrawn",
  "Enrolled",
];
import { Bell, Clock3 } from "lucide-react";
import { alerts, merge, day, days, profileFit, expired } from "./monitor";
import {
  regions,
  regionOf,
  inPlace,
  searchTerms,
  matchesSearch,
} from "./places";
import { initial as init } from "./defaults";
import Copy from "./copy";
import { Avatar } from "./photo";
import Profile from "./profile";
const labels = {
  country: "Country",
  fund: "Funding",
  fee: "Application fee",
  lang: "Language",
  degree: "Degree type",
  career: "Career fit",
};
const kinds = ["Tech", "Research", "Engineering", "Business", "Policy"];

function Select({ label, value, items, change, icon: I }) {
  return (
    <div className={"select " + (value && label ? "selected" : "")}>
      {I && <I size={17} />}
      <span>{value || label}</span>
      <ChevronDown size={15} />
      <select
        aria-label={label || "Selection"}
        value={value || ""}
        onChange={(e) => change(e.target.value)}
      >
        {label && (
          <option value="">
            {label === "Not tracking" ? label : label + " · All"}
          </option>
        )}
        {items.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </div>
  );
}
function Mark({ e }) {
  let l = e.logo;
  return (
    <div className={"mark " + l}>
      {l === "JP" ? (
        <div />
      ) : l === "EU" ? (
        Array.from({ length: 12 }, (_, i) => (
          <i
            key={i}
            style={{ transform: "rotate(" + i * 30 + "deg) translateY(-15px)" }}
          >
            ★
          </i>
        ))
      ) : l === "DAAD" ? (
        <strong>DAAD</strong>
      ) : l === "TR" ? (
        "☾"
      ) : l === "HU" ? (
        <School />
      ) : l === "KAUST" ? (
        <Globe />
      ) : l === "ETH" ? (
        "ETH"
      ) : (
        <Landmark />
      )}
    </div>
  );
}
const dateText = (d) =>
  /^\d{4}-/.test(d)
    ? new Date(d + "T12:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : d;
function Field({ title, v, change, type = "text", items }) {
  return (
    <label className="field">
      {title}
      {items ? (
        <Select items={items} value={v} change={change} />
      ) : (
        <input
          type={type}
          min={type === "number" ? 0 : undefined}
          value={v || ""}
          onChange={(e) => change(e.target.value)}
        />
      )}
    </label>
  );
}
export default function Page({
  account = null,
  login = null,
  signup = null,
  unavailable = false,
} = {}) {
  const owner = useRef("");
  const [photo, setPhoto] = useState(account?.photo || "");
  useEffect(() => setPhoto(account?.photo || ""), [account?.photo]);
  const endpoint = account ? "/api/account" : "/api/state";
  async function authHeaders() {
    if (!account)
      return owner.current ? { Authorization: "Bearer " + owner.current } : {};
    const token = await account.getToken();
    if (!token) throw Error();
    return {
      Authorization: "Bearer " + token,
      "X-Atlas-Session": account.sessionId,
    };
  }
  const [data, set] = useState(init),
    [tab, T] = useState(0),
    [q, Q] = useState(""),
    [f, F] = useState({}),
    [sort, S] = useState("Recommended"),
    [list, L] = useState(false),
    [modal, M] = useState(null),
    [comp, C] = useState([]),
    [sync, Y] = useState("Loading…"),
    [draft, D] = useState({}),
    [task, A] = useState(""),
    [today, Today] = useState("");
  const [checks, setChecks] = useState({}),
    [fetching, B] = useState(true),
    [loadingMore, More] = useState(false);
  const [daily, Daily] = useState({ items: [], reports: [] }),
    [view, V] = useState("Current"),
    [guest, G] = useState(false),
    [failed, Fail] = useState(false);
  const running = useRef(false);
  const [reading, Reading] = useState(true),
    [synced, Synced] = useState(0);
  const [installed, Installed] = useState(false);
  const request = useRef(null),
    lastScan = useRef(undefined),
    install = useRef(null),
    pendingScan = useRef(false);
  async function refreshFeed(rescan = false) {
    Today(day());
    if (rescan) discover();
    request.current?.abort();
    const controller = (request.current = new AbortController());
    const timeout = setTimeout(() => controller.abort(), 18000);
    Reading(true);
    try {
      const r = await fetch("/api/watch", {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!r.ok) throw Error();
      const feed = await r.json();
      if (!Array.isArray(feed.items) || !Array.isArray(feed.reports))
        throw Error();
      if (request.current !== controller) return;
      Daily(feed);
      Fail(false);
      Synced(Date.now());
      const scan = feed.checked || null;
      if (
        !rescan &&
        lastScan.current !== undefined &&
        lastScan.current !== scan
      )
        discover();
      lastScan.current = scan;
    } catch {
      if (request.current === controller) Fail(true);
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) Reading(false);
    }
  }
  async function addApp() {
    const prompt = install.current;
    install.current = null;
    if (prompt) {
      try {
        await prompt.prompt();
        return;
      } catch {}
    }
    M("Install");
  }
  async function discover(more = false) {
    if (running.current) {
      if (!more) pendingScan.current = true;
      return;
    }
    running.current = true;
    if (!more) {
      setChecks({});
      B(true);
    } else More(true);
    let jobs = more
      ? Array.from({ length: 9 }, (_, i) => ({
          ...sources.find((x) => x.key === 18),
          page: i + 1,
        }))
      : sources.map((x) => ({ ...x, page: 0 }));
    async function worker() {
      while (jobs.length) {
        const j = jobs.shift(),
          id = j.key + "_" + j.page;
        let info = { items: [], url: j.url, problem: "Request failed" };
        try {
          let r = await fetch(
            "/api/discover?key=" + j.key + "&page=" + j.page,
            { cache: "no-store", signal: AbortSignal.timeout(22000) },
          );
          if (r.ok) info = await r.json();
        } catch {}
        setChecks((old) => ({
          ...old,
          [id]: {
            ...info,
            provider: j.provider + (j.page ? " · page " + (j.page + 1) : ""),
          },
        }));
      }
    }
    await Promise.all(Array.from({ length: 5 }, worker));
    B(false);
    More(false);
    running.current = false;
    if (pendingScan.current) {
      pendingScan.current = false;
      discover();
    }
  }
  useEffect(() => {
    const offer = (e) => {
      e.preventDefault();
      install.current = e;
    };
    const added = () => {
      Installed(true);
      install.current = null;
    };
    if (
      window.matchMedia("(display-mode: standalone)").matches ||
      navigator.standalone
    )
      added();
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", added);
    const stop = watchLaunch(window, document, day, refreshFeed);
    discover();
    return () => {
      stop();
      request.current?.abort();
      request.current = null;
      window.removeEventListener("beforeinstallprompt", offer);
      window.removeEventListener("appinstalled", added);
    };
  }, []);
  const reports = Object.values(checks),
    ok = reports.filter((r) => r.items.length).length;
  const live = new Map(
    merge(
      daily.items,
      reports.flatMap((r) => r.items),
      today || day(),
    ).map((r) => [r.id, r]),
  );
  const archive = Object.entries(data.apps)
    .map(([id, a]) => a.snapshot)
    .filter(Boolean)
    .map((item) => ({ ...item, archived: true }));
  const lookup = new Map(
    [...archive, ...(data.custom || []), ...live.values()].map((r) => [
      r.id,
      r,
    ]),
  );
  const entries = Array.from(lookup.values());
  const manual = [
    "Full funding",
    "Partial funding",
    "Tuition-free",
    "Tuition waiver",
    "Check funding",
  ];

  const all = (key) =>
    key === "career"
      ? kinds
      : [
          ...new Set([
            ...entries.map((e) => e[key]),
            ...({
              fund: manual,
              lang: [
                "MOI accepted",
                "Varies",
                "Test required",
                "Test or waiver",
                "IELTS or alternative",
              ],
              degree: [
                "MSc",
                "MSc / MA",
                "Joint master’s",
                "Research master’s",
              ],
              fee: ["No fee", "Check fee", "Paid admission", "Waiver possible"],
            }[key] || []),
          ]),
        ]
          .sort()
          .concat(
            key === "lang"
              ? ["English-taught"]
              : key === "fund"
                ? ["Visa support listed"]
                : [],
          );
  const rev = useRef(0),
    pending = useRef(null),
    busy = useRef(false),
    dialog = useRef(null);
  const { ready, apps, extra } = data;
  // Suggest provider data only until the user saves their own choices.
  // Keeping suggestions outside data preserves the first-save import option.
  const p =
    account && !data.p.contactSaved
      ? {
          ...data.p,
          name: data.p.name?.trim() ? data.p.name : account.contact.name,
          email: data.p.email?.trim() ? data.p.email : account.contact.email,
          phone: data.p.phone?.trim() ? data.p.phone : account.contact.phone,
        }
      : data.p;
  async function unlock(event) {
    event.preventDefault();
    M(null);
    const key = String(new FormData(event.currentTarget).get("key") || "");
    if (!key) return;
    C([]);
    T(0);
    clear();
    owner.current = key.trim();
    await load();
  }
  async function load() {
    Y("Loading…");
    try {
      let r = await fetch(endpoint, {
        signal: AbortSignal.timeout(18000),
        cache: "no-store",
        headers: await authHeaders(),
      });
      if (!r.ok) throw 0;
      let x = await r.json();
      if (x.guest) {
        if (account) throw Error();
        if (owner.current)
          window.alert("That key did not unlock the workspace.");
        owner.current = "";
        G(true);
        try {
          const cached = localStorage.getItem("atlasVisitor");
          if (cached) set(JSON.parse(cached));
        } catch {
          Y("Browser storage unavailable. Export your data.");
          return;
        }
        Y("");
        return;
      }
      G(false);
      rev.current = x.rev;
      if (x.data) {
        let d = JSON.parse(x.data);
        set(d);
        if (d.ranked) S("Profile fit");
      }
      Y("");
    } catch {
      Y("Could not load workspace");
    }
  }
  useEffect(() => {
    Today(day());
    load();
    let warn = (e) => {
      if (pending.current || busy.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  useEffect(() => {
    if (modal !== null) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
      A("");
    } else dialog.current?.close();
  }, [modal]);
  async function save() {
    if (busy.current) return;
    busy.current = true;
    Y("Saving…");
    try {
      while (pending.current) {
        let d = pending.current;
        let r = await fetch(endpoint, {
          signal: AbortSignal.timeout(18000),
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...(await authHeaders()),
          },
          body: JSON.stringify({ rev: rev.current, data: d }),
        });
        if (r.status === 409) {
          Y("Another tab saved changes. Export your copy before reloading.");
          return;
        }
        if (!r.ok) throw 0;
        rev.current = (await r.json()).rev;
        if (pending.current === d) pending.current = null;
      }
      Y("");
    } catch {
      Y("Changes unsaved");
    } finally {
      busy.current = false;
    }
  }
  function update(o) {
    if (blocked) return;
    let d = { ...data, ...o };
    set(d);
    if (guest) {
      try {
        localStorage.setItem("atlasVisitor", JSON.stringify(d));
        Y("");
      } catch {
        Y("Browser storage unavailable. Export your data.");
      }
      return;
    }
    pending.current = JSON.stringify(d);
    save();
  }
  function patch(e, x) {
    update({
      apps: {
        ...apps,
        [e.id]: {
          ...apps[e.id],
          ...(e.checked && !e.archived ? { snapshot: e } : {}),
          ...x,
        },
      },
    });
  }
  const app = (e) => apps[e.id] || {},
    date = (e) => app(e).due || e.date;
  function bookmark(e) {
    patch(e, { saved: !app(e).saved });
  }
  function compare(e) {
    C(comp.includes(e.id) ? comp.filter((i) => i !== e.id) : [...comp, e.id]);
  }
  const clear = () => {
    Q("");
    F({});
    setRegion("");
    V("Current");
  };
  function nav(i) {
    T(i);
    clear();
    M(null);
    window.scrollTo(0, 0);
  }
  const eligible = (e) => {
    let a = [],
      cs = /comput|informat|software|cse|data science/i.test(p.field),
      paid = e.fee !== "No fee";
    if (p.education === "Before final year")
      a.push("Check when you can provide a completed bachelor’s degree.");
    if (!cs && /Computer Science|DEAI/.test(e.name))
      a.push("Verify equivalent computer science credits.");
    if (p.graduation && /^20/.test(date(e)) && p.graduation > date(e))
      a.push(
        "Your graduation follows this deadline. Confirm provisional degree evidence is accepted.",
      );
    if (p.fee !== "" && paid)
      a.push(
        "Confirm costs against your $" +
          p.fee +
          " limit" +
          (e.fee === "Waiver possible" ? " and request a waiver." : "."),
      );
    if (
      p.fund === "Full funding" &&
      e.fund !== "Full funding" &&
      e.fund !== "Check funding"
    )
      a.push(
        "Find additional living support" +
          (p.monthly ? " within your $" + p.monthly + "/month budget." : "."),
      );
    if (!["IELTS", "TOEFL"].includes(p.english))
      a.push(
        e.lang === "Test required"
          ? "MOI alone is insufficient. Obtain an accepted certificate."
          : e.lang === "MOI accepted" && p.english === "English-medium degree"
            ? "Confirm your transcript or letter states English as the teaching language."
            : "Verify English test exemptions before relying on MOI.",
      );
    if (e.provider === "Stipendium Hungaricum")
      a.push(
        "Check whether " +
          (p.nationality || "your country") +
          " has an eligible sending partner and field.",
      );
    if (e.fund === "Check funding")
      a.push("Funding is unconfirmed. Check this intake before budgeting.");
    if (p.career && !e.career.includes(p.career))
      a.push("Review career alignment with " + p.career + ".");
    if (/^20/.test(date(e)) && date(e) < today)
      a.push("Listed date has passed. Find the next intake.");
    if (p.until && /^20/.test(date(e)) && date(e) > p.until)
      a.push("Deadline is later than your target window.");
    return a;
  };
  const fits = new Map(
    entries.map((b) => [b.id, profileFit(b, p, today || day())]),
  );
  const fit = (b) => fits.get(b.id);
  const score = (e) => {
    const result = fit(e);
    return (
      Number(result.suggested) * 100 +
      result.reasons.length * 3 -
      result.conflicts.length * 5 -
      result.checks.length -
      eligible(e).length
    );
  };
  const tasks = (e) => [
    ...new Set([
      0,
      1,
      2,
      3,
      4,
      ...e.extra,
      ...(p.english === "English-medium degree" && e.lang !== "Test required"
        ? [6]
        : []),
      ...extra.map((_, i) => i + 12),
    ]),
  ];
  const documentName = (i) => docs[i] || extra[i - 12];
  const messages = alerts(entries, data, today || day());
  const fresh = (x) =>
    x.first && days(x.first, today) >= -6 && !expired(x, today);
  const changed = (x) => x.changed && days(x.changed, today) >= -6;
  const views = {
    Current: (x) => !expired(x, today),
    "New this week": fresh,
    ...(data.ranked ? { "Profile matches": (x) => fit(x).suggested } : {}),
    "Changed dates": changed,
    Expired: (x) => expired(x, today),
    "All listings": () => true,
  };
  const [region, setRegion] = useState("");
  const [limits, setLimits] = useState({});
  useEffect(() => setLimits({}), [q, f, tab, view, region, sort]);
  const search = searchTerms(q);
  const activeRegion =
    regionOf(search.place) ||
    region ||
    regions.find(
      (r) =>
        search.place &&
        entries.some(
          (b) => inPlace(b.country, search.place) && inPlace(b.country, r),
        ),
    ) ||
    "";
  const typedCountry =
    search.place && !regionOf(search.place)
      ? entries.find((b) => inPlace(b.country, search.place))?.country
      : "";
  function chooseRegion(next) {
    setRegion(next);
    F({ ...f, country: "" });
    if (search.place) Q(search.keywords.join(" "));
  }
  function chooseCountry(country) {
    if (search.place) Q(search.keywords.join(" "));
    setRegion(activeRegion);
    F({
      ...f,
      country: country === (f.country || typedCountry) ? "" : country,
    });
  }
  const filtered = entries.filter(
    (e) =>
      ((tab === 0 && live.has(e.id) && (views[view] || views.Current)(e)) ||
        (tab === 1 && app(e).saved) ||
        (tab === 2 && app(e).status)) &&
      Object.entries(f).every(
        ([k, v]) =>
          k === "country" ||
          !v ||
          (v === "English-taught"
            ? e.taught
            : v === "Visa support listed"
              ? /visa/i.test(e.coverage)
              : k === "career"
                ? e.career.includes(v)
                : k === "status"
                  ? app(e).status === v
                  : e[k] === v),
      ) &&
      matchesSearch(e, { ...search, place: "" }),
  );
  const within = filtered.filter((b) => inPlace(b.country, activeRegion));
  const destinations = Array.from(new Set(within.map((b) => b.country)))
    .map((c) => [c, within.filter((b) => b.country === c)])
    .sort(
      ([a], [b]) =>
        Number(!!regionOf(a)) - Number(!!regionOf(b)) || a.localeCompare(b),
    );
  const countryCount = destinations.filter(([c]) => !regionOf(c)).length;
  const rows = within.filter(
    (b) =>
      (!f.country || b.country === f.country) &&
      inPlace(b.country, search.place),
  );
  const order = (e) => (/^20/.test(date(e)) ? date(e) : "z");
  rows.sort((a, b) =>
    sort === "Deadline"
      ? order(a).localeCompare(order(b))
      : sort === "Name A–Z"
        ? a.name.localeCompare(b.name)
        : (sort === "Profile fit"
            ? score(b) - score(a)
            : Number(b.fund === "Full funding") -
                Number(a.fund === "Full funding") ||
              Number(b.fee === "No fee" && b.fund !== "Check funding") -
                Number(a.fee === "No fee" && a.fund !== "Check funding") ||
              order(a).localeCompare(order(b))) || a.name.localeCompare(b.name),
  );
  const blocked = sync === "Loading…" || sync.startsWith("Could");
  const home = account && !blocked && tab === 0;
  const tracked = home
    ? entries.filter((b) => app(b).saved || app(b).status)
    : [];
  const upcoming = tracked
    .flatMap((b) => {
      const a = app(b);
      if (a.status && !["Saved", "Preparing"].includes(a.status)) return [];
      return [...new Set([b.date, a.due])].map((d) => ({
        b,
        d,
        left: days(d, today || day()),
        personal: d === a.due && d !== b.date,
      }));
    })
    .filter((x) => Number.isFinite(x.left) && x.left >= 0)
    .sort((a, b) => a.left - b.left)[0];
  const matches =
    home && data.ranked
      ? [...live.values()].filter((b) => fit(b).suggested)
      : [];
  const firstName = p.name?.trim().split(/\s+/)[0];
  const personalize =
    tab === 0 &&
    data.ranked &&
    view !== "Expired" &&
    view !== "Profile matches" &&
    ["Recommended", "Profile fit"].includes(sort);
  const suggestions = personalize ? rows.filter((b) => fit(b).suggested) : [];
  const others = personalize ? rows.filter((b) => !fit(b).suggested) : rows;
  const sections = personalize
    ? [
        ["Suggested for you", suggestions],
        ["Other opportunities", others],
      ]
    : [["", rows]];
  function explanation(b, detailed = false) {
    if (!data.ranked) return null;
    const { suggested, reasons, checks, conflicts } = fit(b);
    const notes = [...conflicts, ...checks];
    return (
      <div className="fitSummary">
        {suggested && <small className="why">{reasons.join(" · ")}</small>}
        {notes.length > 0 && (
          <small className="fitNote">
            {detailed ? notes.join(" · ") : notes[0]}
          </small>
        )}
      </div>
    );
  }
  const e = lookup.get(modal);
  function progress(b) {
    return (
      tasks(b).filter((i) => app(b).done?.includes(i)).length +
      " / " +
      tasks(b).length +
      " checked"
    );
  }
  function tick(b, i) {
    let a = app(b).done || [];
    patch(b, {
      status: app(b).status || "Preparing",
      done: a.includes(i) ? a.filter((j) => j !== i) : [...a, i],
    });
  }
  function download() {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    a.download = "ScholarAtlas.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function profile() {
    D({ ...p });
    M("Profile");
  }
  const status = (b) => (
    <Select
      label="Not tracking"
      items={options}
      value={app(b).status}
      change={(v) => patch(b, { status: v, saved: v ? true : app(b).saved })}
    />
  );
  const compareButton = (b) => (
    <button
      className={"compare " + (comp.includes(b.id) ? "blue" : "")}
      disabled={comp.length >= 4 && !comp.includes(b.id)}
      onClick={() => compare(b)}
    >
      <span>{comp.includes(b.id) && <Check size={13} />}</span>Compare
    </button>
  );
  const saveButton = (b) => (
    <button
      className={"bookmark " + (app(b).saved ? "blue" : "")}
      aria-label={(app(b).saved ? "Unsave " : "Save ") + b.name}
      onClick={() => bookmark(b)}
    >
      <Bookmark size={21} fill={app(b).saved ? "currentColor" : "none"} />
    </button>
  );
  const header = (b) => (
    <div className="row start">
      <Mark e={b} />
      <div className="grow">
        <h3>
          <button onClick={() => M(b.id)}>{b.name}</button>
        </h3>
        <div className="location">
          <span>{b.flag}</span> {b.country}
        </div>
      </div>
      {saveButton(b)}
    </div>
  );

  return (
    <>
      <header>
        <div className="wrap row">
          <button className="brand" onClick={() => nav(0)}>
            <GraduationCap size={36} strokeWidth={2.3} />
            ScholarAtlas
          </button>
          <nav>
            {tabs.map((n, i) => {
              let Icon = icons[i];
              return (
                <button
                  key={n}
                  className={tab === i ? "active" : ""}
                  onClick={() => nav(i)}
                >
                  <Icon size={18} />
                  {n}
                </button>
              );
            })}
          </nav>
          <div className="row account">
            {account ? (
              <button
                disabled={sync === "Saving…"}
                onClick={async () => {
                  try {
                    if (
                      pending.current &&
                      !window.confirm(
                        "Unsaved edits will be lost. Cancel to export them first, or continue to sign out.",
                      )
                    )
                      return;
                    await account.logout();
                  } catch {
                    window.alert(
                      "Could not sign out. Check your connection and retry.",
                    );
                  }
                }}
              >
                Sign out
              </button>
            ) : guest ? (
              login ? (
                <button onClick={login}>Sign in</button>
              ) : (
                <button onClick={() => M("Unlock")}>Unlock</button>
              )
            ) : (
              <button disabled={!!sync} onClick={() => location.reload()}>
                Lock
              </button>
            )}
            <button
              className="bell"
              aria-label="My alerts"
              onClick={() => M("Alerts")}
            >
              <Bell size={20} />
              {messages.length > 0 && <b>{messages.length}</b>}
            </button>
            <button
              className="avatar"
              disabled={blocked}
              onClick={profile}
              aria-label="My profile"
            >
              <Avatar name={p.name} url={photo} />
              <ChevronDown size={16} />
            </button>
          </div>
        </div>
      </header>
      {sync && (
        <div className="notice">
          {sync}{" "}
          {sync.startsWith("Could") ? (
            <button onClick={load}>Retry</button>
          ) : sync.includes("unsaved") ? (
            <>
              <button onClick={save}>Retry</button>{" "}
              <button onClick={download}>Export</button>
            </>
          ) : sync.startsWith("Another") ? (
            <button onClick={download}>Export</button>
          ) : null}
        </div>
      )}
      <div inert={blocked || undefined}>
        {tab === 0 ? (
          <section className="hero">
            <div className="wrap">
              {home && (
                <div className="workspaceTag">
                  <ShieldCheck size={16} />
                  Private workspace
                </div>
              )}
              <h1 className={home ? "personalTitle" : undefined}>
                {home
                  ? firstName
                    ? "Welcome, " + firstName
                    : "Your scholarship dashboard"
                  : "Explore scholarships"}
              </h1>
              <p>
                {home
                  ? data.ranked
                    ? "Review your matches or explore scholarships worldwide."
                    : "Set your preferences to get scholarship suggestions."
                  : "Search by country or continent, then compare funding and entry requirements."}
              </p>
              <div className="search">
                <Search size={21} />
                <input
                  aria-label="Search opportunities"
                  placeholder="Try Japan, Europe or computer science"
                  value={q}
                  onChange={(ev) => {
                    Q(ev.target.value);
                    if (searchTerms(ev.target.value).place) {
                      setRegion("");
                      F({ ...f, country: "" });
                    }
                  }}
                />
                {q && (
                  <button aria-label="Clear search" onClick={() => Q("")}>
                    <X size={17} />
                  </button>
                )}
              </div>
            </div>
          </section>
        ) : (
          <div className="wrap section">
            <h1>
              {["", "Saved opportunities", "Applications", "Documents"][tab]}
            </h1>
            <p>
              {
                [
                  "",
                  "Bookmark opportunities to build your shortlist.",
                  "Track deadlines, decisions and individual submission checklists.",
                  "Mark documents you have ready. Each application has its own submission checklist.",
                ][tab]
              }
            </p>
          </div>
        )}
        <main className="wrap">
          {guest && (
            <div className="visitor">
              <strong>Guest mode</strong> Saves stay in this browser.
              {login && " Sign in to sync your work across devices."}{" "}
              {signup && (
                <>
                  <button onClick={signup}>Create account</button>{" "}
                  <button onClick={() => M("Unlock")}>Owner unlock</button>
                </>
              )}
              {unavailable && (
                <>
                  {" "}
                  Sign-in unavailable.{" "}
                  <button onClick={() => location.reload()}>Retry</button>
                </>
              )}
            </div>
          )}
          {home && (
            <section aria-label="Your progress" className="desk">
              <div className="deskGrid">
                {[
                  [
                    Compass,
                    data.ranked ? matches.length : "Set up",
                    data.ranked ? "Profile matches" : "My preferences",
                    () => {
                      if (!data.ranked) return profile();
                      clear();
                      V("Profile matches");
                      S("Profile fit");
                      document
                        .getElementById("atlasResults")
                        ?.scrollIntoView({ block: "start" });
                    },
                  ],
                  [
                    Bookmark,
                    tracked.filter((b) => app(b).saved).length,
                    "Saved",
                    () => nav(1),
                  ],
                  [
                    FolderOpen,
                    tracked.filter((b) => app(b).status).length,
                    "Applications",
                    () => nav(2),
                  ],
                  [
                    Files,
                    ready.length + " / " + (docs.length + extra.length),
                    "Documents ready",
                    () => nav(3),
                  ],
                ].map(([Icon, value, title, action]) => (
                  <button key={title} onClick={action}>
                    <Icon size={21} />
                    <span>
                      <strong>{value}</strong>
                      {title}
                    </span>
                  </button>
                ))}
              </div>
              <div className="nextStep">
                {upcoming ? (
                  <button onClick={() => M(upcoming.b.id)}>
                    <CalendarDays size={18} />
                    <span>
                      <strong>
                        {upcoming.personal
                          ? "Personal deadline"
                          : "Next deadline"}{" "}
                        ·{" "}
                        {upcoming.left === 0
                          ? "Today"
                          : upcoming.left === 1
                            ? "Tomorrow"
                            : upcoming.d}
                      </strong>{" "}
                      · {upcoming.b.name}
                      {upcoming.b.archived ? " · Verify date" : ""}
                    </span>
                  </button>
                ) : !data.ranked ? (
                  <button onClick={profile}>
                    <UserRound size={18} />
                    Choose destinations, funding and language preferences
                  </button>
                ) : !tracked.length ? (
                  <span>Save a scholarship to track its deadline here.</span>
                ) : (
                  <span>No upcoming deadlines on your shortlist.</span>
                )}
                <button onClick={profile}>Edit profile</button>
              </div>
            </section>
          )}
          {account && (
            <div className="visitor">
              {home ? "Signed in as " : "Private workspace · "}
              {account.label}{" "}
              <button onClick={account.settings}>Account settings</button>{" "}
              {!sync && rev.current === 0 && (
                <button onClick={() => M("Copy")}>Copy existing work</button>
              )}
            </div>
          )}
          <div className="mobileSync">
            <span role="status">
              {reading
                ? "Checking for scholarship updates…"
                : failed
                  ? "Couldn’t refresh. Results may be outdated."
                  : synced
                    ? "Feed checked · " +
                      new Date(synced).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "numeric",
                        minute: "2-digit",
                      })
                    : ""}
            </span>
            {failed && <button onClick={() => refreshFeed(true)}>Retry</button>}
            {!installed && (
              <button className="installAtlas" onClick={addApp}>
                <Smartphone size={16} />
                Install app
              </button>
            )}
          </div>
          {tab === 3 ? (
            <div className="panel">
              <h2>
                {ready.length} of {docs.length + extra.length} ready
              </h2>
              <progress value={ready.length} max={docs.length + extra.length} />
              {docs.concat(extra).map((n, i) => (
                <label className="check" key={i}>
                  <input
                    type="checkbox"
                    checked={ready.includes(i)}
                    onChange={() =>
                      update({
                        ready: ready.includes(i)
                          ? ready.filter((j) => j !== i)
                          : [...ready, i],
                      })
                    }
                  />
                  {n}
                </label>
              ))}
              <form
                className="row"
                onSubmit={(ev) => {
                  ev.preventDefault();
                  if (task.trim()) {
                    update({ extra: [...extra, task.trim()] });
                    A("");
                  }
                }}
              >
                <input
                  className="grow"
                  placeholder="New reusable checklist item"
                  value={task}
                  onChange={(ev) => A(ev.target.value)}
                />
                <button className="primary">Add item</button>
              </form>
              <p>
                Readiness records only. Keep original files in your own storage.
              </p>
            </div>
          ) : (
            <>
              {tab === 2 && (
                <button
                  className="primary"
                  onClick={() => {
                    D({
                      name: "",
                      country: "",
                      fund: "Full funding",
                      fee: "Check fee",
                      lang: "Varies",
                      degree: "MSc",
                      career: p.career,
                      date: "",
                      coverage: "",
                      rules: "",
                      next: "Review the official call.",
                      url: "",
                      flag: "🌐",
                      logo: "custom",
                      extra: [],
                    });
                    M("Add");
                  }}
                >
                  <Plus size={16} />
                  Add opportunity
                </button>
              )}
              {tab === 0 && (
                <div className="livebar">
                  <div className="row">
                    <Radio size={18} />
                    <strong>
                      {fetching
                        ? "Checking official sources…"
                        : loadingMore
                          ? "Reading EU catalog…"
                          : ok
                            ? "Official sources"
                            : "No live results"}
                    </strong>
                    <span>
                      {ok} of {fetching ? sources.length : reports.length} pages
                      returned listings
                    </span>
                  </div>
                  <div className="row">
                    <button onClick={() => M("Sources")}>Source report</button>
                    <button
                      className="refresh"
                      onClick={() => refreshFeed(true)}
                      disabled={fetching || loadingMore}
                    >
                      <RefreshCw size={16} />
                      Refresh
                    </button>
                  </div>
                </div>
              )}
              {tab === 0 && (
                <div className="watchbar" id="atlasResults">
                  {account && view === "Profile matches" && (
                    <button onClick={clear}>Browse all scholarships</button>
                  )}
                  <div>
                    <Clock3 size={16} />
                    {daily.checked
                      ? "Daily scan · " +
                        new Date(daily.checked).toLocaleString("en-IN", {
                          timeZone: "Asia/Kolkata",
                          day: "numeric",
                          month: "short",
                          hour: "numeric",
                          minute: "2-digit",
                        }) +
                        " IST"
                      : "Awaiting first daily scan"}
                  </div>
                  <button onClick={() => M("Alerts")}>
                    <Bell size={16} />
                    My alerts ({messages.length})
                  </button>
                  <Select items={Object.keys(views)} value={view} change={V} />
                </div>
              )}
              {tab === 0 && (
                <section aria-label="Browse destinations" className="places">
                  <div className="placesHead">
                    <Globe size={18} />
                    <strong>Explore destinations</strong>
                    <span>
                      {countryCount}{" "}
                      {countryCount === 1 ? "country" : "countries"} with
                      listings
                    </span>
                  </div>
                  <div className="placeButtons">
                    {["Worldwide", ...regions].map((label) => {
                      const key = label === "Worldwide" ? "" : label;
                      return (
                        <button
                          key={label}
                          aria-pressed={activeRegion === key}
                          onClick={() => chooseRegion(key)}
                        >
                          {label}
                          <small>
                            {
                              filtered.filter((b) => inPlace(b.country, key))
                                .length
                            }
                          </small>
                        </button>
                      );
                    })}
                  </div>
                  {(activeRegion || typedCountry || f.country) && (
                    <div className="countryButtons">
                      {destinations.map(([country, items]) => (
                        <button
                          key={country}
                          aria-pressed={(f.country || typedCountry) === country}
                          onClick={() => chooseCountry(country)}
                        >
                          {items[0].flag}{" "}
                          {regionOf(country) ? "Regional programmes" : country}{" "}
                          <b>{items.length}</b>
                        </button>
                      ))}
                      {!destinations.length && (
                        <span>
                          No destinations for these filters. Try another region
                          or reset your search.
                        </span>
                      )}
                    </div>
                  )}
                  {activeRegion &&
                    destinations.some(([country]) => regionOf(country)) && (
                      <p>
                        Regional programmes have no confirmed country breakdown.
                        Choose a country to see confirmed destinations only.
                      </p>
                    )}
                  {!data.ranked ? (
                    <p>
                      <button className="blue" onClick={profile}>
                        Set up my profile
                      </button>{" "}
                      to see suggestions alongside all other results.
                    </p>
                  ) : (
                    <p>
                      Suggestions use your saved preferences. Check eligibility
                      and dates with each provider.
                    </p>
                  )}
                </section>
              )}
              <div className="filters">
                {Object.keys(labels).map((k) => (
                  <Select
                    key={k}
                    label={labels[k]}
                    value={
                      k === "country" && typedCountry ? typedCountry : f[k]
                    }
                    items={
                      k === "country" && tab === 0
                        ? destinations.map(([c]) => c)
                        : all(k)
                    }
                    change={(v) => {
                      if (k === "country" && tab === 0) {
                        if (search.place) Q(search.keywords.join(" "));
                        setRegion(activeRegion);
                      }
                      F({ ...f, [k]: v });
                    }}
                  />
                ))}
                {tab === 2 && (
                  <Select
                    label="Status"
                    items={options}
                    value={f.status}
                    change={(v) => F({ ...f, status: v })}
                  />
                )}
                <button className="profile" onClick={profile}>
                  <UserRound size={17} />
                  My profile
                </button>
              </div>
              <div className="row results">
                <h2>
                  {rows.length}{" "}
                  {rows.length === 1 ? "opportunity" : "opportunities"}
                </h2>
                {(q ||
                  region ||
                  view !== "Current" ||
                  Object.values(f).some(Boolean)) && (
                  <button className="blue" onClick={clear}>
                    Reset
                  </button>
                )}
                <div className="grow" />
                <Select
                  icon={ArrowDownUp}
                  items={["Recommended", "Profile fit", "Deadline", "Name A–Z"]}
                  value={sort}
                  change={S}
                />
                <div className="switch">
                  {[LayoutGrid, List].map((I, i) => (
                    <button
                      aria-label={i ? "List view" : "Grid view"}
                      key={i}
                      className={+list === i ? "on" : ""}
                      onClick={() => L(!!i)}
                    >
                      <I size={17} />
                    </button>
                  ))}
                </div>
              </div>
              {tab === 0 && !rows.length && fetching ? (
                <div className="cards">
                  {[1, 2, 3].map((x) => (
                    <article className="skeleton" key={x} />
                  ))}
                </div>
              ) : tab === 0 && !live.size ? (
                <div className="panel">
                  <h2>No official listings could be retrieved</h2>
                  <p>
                    Check the source report or retry. Your saved applications
                    are still available.
                  </p>
                  <button className="primary" onClick={() => M("Sources")}>
                    View sources
                  </button>
                </div>
              ) : (
                rows.length === 0 && (
                  <div className="panel">
                    <h2>
                      No{" "}
                      {tab === 1
                        ? "saved opportunities"
                        : tab === 2
                          ? "applications"
                          : "matches"}{" "}
                      here yet
                    </h2>
                    <p>
                      {tab === 2
                        ? "Open an opportunity and choose Start tracking."
                        : tab === 1
                          ? "Use the bookmark on any opportunity to save it."
                          : "Try a broader search or remove a filter."}
                    </p>
                    <button className="primary" onClick={() => nav(0)}>
                      Explore all
                    </button>
                  </div>
                )
              )}
              {personalize && rows.length > 0 && suggestions.length === 0 && (
                <p className="emptyMatch">
                  No close matches yet. You can still explore every result
                  below.
                </p>
              )}
              {view === "Profile matches" && (
                <button className="blue" onClick={() => V("Current")}>
                  Show other opportunities too
                </button>
              )}
              {personalize && suggestions.length > 0 && others.length > 0 && (
                <button
                  className="jumpOther blue"
                  onClick={() =>
                    document
                      .getElementById("otherResults")
                      ?.scrollIntoView({ block: "start" })
                  }
                >
                  See {others.length} other opportunities
                </button>
              )}
              {sections.map(
                ([name, group]) =>
                  group.length > 0 && (
                    <section
                      key={name}
                      id={
                        name === "Other opportunities"
                          ? "otherResults"
                          : undefined
                      }
                      className="resultGroup"
                    >
                      {name && (
                        <h2>
                          {name} <span>{group.length}</span>
                        </h2>
                      )}
                      <div className={"cards " + (list ? "list" : "")}>
                        {group.slice(0, limits[name] || 12).map((b) => (
                          <article
                            key={b.id}
                            onClick={(ev) => {
                              if (!ev.target.closest("button,select,.select"))
                                M(b.id);
                            }}
                          >
                            {header(b)}
                            {explanation(b)}
                            <div className="tags">
                              {expired(b, today) ? (
                                <span className="late">Expired</span>
                              ) : changed(b) ? (
                                <span>{b.kind}</span>
                              ) : fresh(b) ? (
                                <span>New</span>
                              ) : null}
                              {b.reviewedOn ? (
                                <span>Reviewed {dateText(b.reviewedOn)}</span>
                              ) : (
                                b.research && <span>Web review</span>
                              )}
                              {!b.reviewedOn && b.last && b.last < today && (
                                <span className="old">
                                  Last seen {dateText(b.last)}
                                </span>
                              )}
                              {b.recheck && (
                                <span className="old">Recheck date</span>
                              )}
                            </div>
                            <div className="provider">
                              <Globe size={14} />
                              {b.archived ? "Saved copy · " : ""}
                              {b.provider ||
                                (b.archived
                                  ? "Previous catalog"
                                  : "Personal entry")}
                            </div>
                            <div className="facts">
                              <div>
                                <GraduationCap />
                                <strong
                                  className={
                                    b.fund === "Full funding" ? "green" : ""
                                  }
                                >
                                  {b.fund === "Full funding"
                                    ? "Fully funded"
                                    : b.fund}
                                </strong>
                              </div>
                              <div>
                                <Wallet />
                                {b.fee === "No fee"
                                  ? "No application fee"
                                  : b.fee === "Check fee"
                                    ? "Verify application fee"
                                    : b.fee}
                              </div>
                              <div>
                                <Languages />
                                {b.lang === "Varies"
                                  ? "Language varies"
                                  : b.lang}
                              </div>
                            </div>
                            {tab === 2 && (
                              <div className="tracking">
                                {status(b)}
                                <p>
                                  {progress(b)} · {app(b).action || b.next}
                                </p>
                              </div>
                            )}
                            <footer>
                              <CalendarDays size={16} />
                              <span className="grow">{dateText(date(b))}</span>
                              {compareButton(b)}
                            </footer>
                          </article>
                        ))}
                      </div>
                      {group.length > (limits[name] || 12) && (
                        <button
                          className="more primary"
                          onClick={() =>
                            setLimits((prev) => ({
                              ...prev,
                              [name]: (prev[name] || 12) + 12,
                            }))
                          }
                        >
                          Show more · {group.length - (limits[name] || 12)}{" "}
                          remaining
                        </button>
                      )}
                    </section>
                  ),
              )}
              {tab === 0 &&
                !fetching &&
                checks["18_0"]?.items.length > 0 &&
                !checks["18_1"] && (
                  <button
                    className="more primary"
                    disabled={loadingMore}
                    onClick={() => discover(true)}
                  >
                    Search remaining Erasmus Mundus pages
                  </button>
                )}
              <p className="fine">
                Daily results are combined with fresh directory checks. New
                means first seen in the past seven days. Current includes
                unknown deadlines. A listing does not guarantee current funding
                or an open intake. Confirm requirements with the provider.
              </p>
            </>
          )}
        </main>
      </div>
      {comp.length > 0 && (
        <div className="tray row">
          <Scale size={19} />
          {comp.length} of 4 selected
          <button onClick={() => C([])}>Clear</button>
          <button
            disabled={comp.length < 2}
            className="primary"
            onClick={() => M("Compare")}
          >
            Compare
          </button>
        </div>
      )}
      <dialog
        ref={dialog}
        className={
          modal === "Compare" ? "wide" : modal === "Profile" ? "prDialog" : ""
        }
        onCancel={() => M(null)}
        onClick={(ev) => {
          if (ev.target === dialog.current) M(null);
        }}
      >
        <section>
          <div className="row title">
            <h2 className="grow">
              {e
                ? "Opportunity details"
                : modal === "Compare"
                  ? "Compare opportunities"
                  : modal === "Add"
                    ? "Add opportunity"
                    : modal === "Sources"
                      ? "Source report"
                      : modal === "Alerts"
                        ? "My alerts"
                        : modal === "Copy"
                          ? "Copy existing work"
                          : modal === "Unlock"
                            ? "Private workspace"
                            : modal === "Install"
                              ? "Install ScholarAtlas"
                              : "My profile"}
            </h2>
            {sync && <small>{sync}</small>}
            <button aria-label="Close" onClick={() => M(null)}>
              <X />
            </button>
          </div>
          {modal === "Copy" && account && (
            <Copy
              target={account.label}
              confirm={(source) => {
                if (!sync && !rev.current && !pending.current) {
                  M(null);
                  update(source);
                }
              }}
            />
          )}
          {!account && modal === "Unlock" && (
            <form onSubmit={unlock}>
              <p>
                Enter the owner key for this deployment. Reloading the page
                locks the workspace again.
              </p>
              <input
                aria-label="Owner key"
                type="password"
                name="key"
                required
                autoComplete="off"
              />{" "}
              <button className="primary">Unlock</button>
            </form>
          )}
          {modal === "Install" && (
            <>
              <p>
                Open ScholarAtlas from your home screen to check for new
                scholarships whenever you’re online.
              </p>
              <h3>Android</h3>
              <p>
                In Chrome, open the three-dot menu. Choose Install and create
                shortcut or Add to Home screen, then Install if available.
              </p>
              <h3>iPhone</h3>
              <p>
                In Safari, tap Share and choose Add to Home Screen. Turn on Open
                as Web App if available and tap Add.
              </p>
              <p>
                Sign in if available for a private tracker. Guest saves stay in
                the browser where you made them.
              </p>
            </>
          )}
          {modal === "Alerts" && (
            <>
              <p>
                New matches and changes stay here for seven days. Deadline
                reminders cover saved opportunities and profile matches at 30,
                15, 7 and 2 days, plus the due date. Dates use India time.
              </p>
              {!messages.length && (
                <p>
                  No alerts right now. Save opportunities or edit your profile
                  to personalize this list.
                </p>
              )}
              {messages.map((a, i) => (
                <button className="alertItem" key={i} onClick={() => M(a.id)}>
                  <span>{a.type}</span>
                  <strong>{a.name}</strong>
                  <small>{a.reason}</small>
                </button>
              ))}
            </>
          )}
          {modal === "Sources" && (
            <>
              <p>
                Discover reads official directories and award pages directly.
                Some host sites restrict automated access. A failed page
                contributes no results. Deadlines and fee policies may require
                separate checks.
              </p>
              {daily.checked && (
                <details>
                  <summary>
                    Daily scan · {daily.items.length} unique records in history
                  </summary>
                  <p>
                    Web reviews add official awards beyond the fixed
                    directories. Last seen dates show when a record was
                    confirmed. A missing listing alone does not prove expiry.
                  </p>
                  {daily.reports.map((r) => (
                    <div className="report" key={r.url}>
                      <a href={r.url} target="_blank" rel="noreferrer">
                        {r.provider}
                      </a>
                      {r.problem || r.count + " listings"}
                    </div>
                  ))}
                </details>
              )}
              <h4>Current browser checks</h4>
              {reports.map((r) => (
                <div className="report" key={r.url}>
                  <a target="_blank" rel="noreferrer" href={r.url}>
                    {r.provider}
                  </a>
                  <span>
                    {r.problem || r.items.length + " listings"}{" "}
                    {r.warning || ""}
                  </span>
                  <small>
                    {r.checked && new Date(r.checked).toLocaleString()}
                  </small>
                </div>
              ))}
              {(fetching || loadingMore) && <p>Checking more pages…</p>}
            </>
          )}
          {modal === "Add" && (
            <form
              onSubmit={(ev) => {
                ev.preventDefault();
                let id = crypto.randomUUID();
                update({
                  custom: [
                    ...(data.custom || []),
                    { ...draft, id, date: draft.date || "Check deadline" },
                  ],
                  apps: { ...apps, [id]: { saved: true, status: "Preparing" } },
                });
                clear();
                M(id);
              }}
            >
              <div className="form">
                {[
                  ["name", "Opportunity name"],
                  ["country", "Country"],
                  ["url", "Official HTTPS link"],
                  ["date", "Deadline", null, "date"],
                  ...Object.entries(labels)
                    .filter(([k]) => k !== "country")
                    .map(([k, n]) => [
                      k,
                      n,
                      all(k).filter(
                        (x) =>
                          !["English-taught", "Visa support listed"].includes(
                            x,
                          ),
                      ),
                    ]),
                  ["coverage", "Funding and visa support"],
                  ["rules", "Eligibility and documents"],
                  ["next", "Next action"],
                ].map(([k, n, items, t]) => (
                  <Field
                    key={k}
                    title={n}
                    v={draft[k]}
                    items={items}
                    type={t}
                    change={(v) => D({ ...draft, [k]: v })}
                  />
                ))}
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  checked={!!draft.taught}
                  onChange={(ev) => D({ ...draft, taught: ev.target.checked })}
                />
                English-taught
              </label>
              <p>
                Enter a name, country and official https:// link to start
                tracking.
              </p>
              <button
                className="primary"
                disabled={
                  !draft.name.trim() ||
                  !draft.country.trim() ||
                  !/^https:\/\/[^\s/]+\.[^\s/]+/i.test(draft.url)
                }
              >
                Save and track
              </button>
            </form>
          )}
          {modal === "Profile" && (
            <Profile
              account={account}
              guest={guest}
              photo={photo}
              onPhoto={setPhoto}
              draft={draft}
              setDraft={D}
              careers={kinds}
              download={download}
              save={() => {
                update({
                  p: account ? { ...draft, contactSaved: true } : draft,
                  ranked: true,
                });
                S("Profile fit");
                M(null);
              }}
            />
          )}
          {e && (
            <>
              {header(e)}
              {expired(e, today) && (
                <p>
                  Listed deadline passed. Keep this saved to watch for the next
                  cycle.
                </p>
              )}
              {changed(e) && (
                <p>
                  {e.kind} · Previously {dateText(e.was)}
                </p>
              )}
              {e.recheck && (
                <p>
                  The latest scan could not verify this date. Check the provider
                  page.
                </p>
              )}
              <div className="proof">
                {e.archived
                  ? "Saved copy · Not confirmed in this search"
                  : e.reviewedOn
                    ? "Reviewed " + dateText(e.reviewedOn) + " · " + e.provider
                    : e.checked
                      ? "Fetched from " + e.provider
                      : "Personal entry"}
                {e.checked && !e.reviewedOn && (
                  <small>{new Date(e.checked).toLocaleString()}</small>
                )}
                {e.source && e.source !== e.url && (
                  <a href={e.source} target="_blank" rel="noreferrer">
                    Directory listing
                  </a>
                )}
                {e.policy && (
                  <a href={e.policy} target="_blank" rel="noreferrer">
                    Fee policy
                  </a>
                )}
                {e.announcement && (
                  <a href={e.announcement} target="_blank" rel="noreferrer">
                    Announcement
                  </a>
                )}
              </div>
              <div className="row actions">
                <a
                  className="primary"
                  href={e.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Official page
                </a>
                {e.more && (
                  <a href={e.more} target="_blank" rel="noreferrer">
                    Additional source
                  </a>
                )}
                {compareButton(e)}
              </div>
              <h4>
                {e.degree} · {e.fund} · {e.fee}
              </h4>
              <p>{e.coverage}</p>
              <h4>
                {e.lang} · {dateText(e.date)}
              </h4>
              {e.citizenships?.length > 0 && (
                <p>
                  <strong>Eligible citizenships</strong> ·{" "}
                  {e.citizenships.join(", ")}
                </p>
              )}
              <p>{e.rules}</p>
              {data.ranked && (
                <section className="fitDetail">
                  <strong>
                    {fit(e).suggested
                      ? "Why this was suggested"
                      : "How this compares with your preferences"}
                  </strong>
                  {explanation(e, true)}
                </section>
              )}
              <p>
                Visa planning · Confirm financial proof, award letters and
                appointment timing with the destination consulate.
              </p>
              <h4>Eligibility checks for {p.name}</h4>
              <p>
                {p.field} · {p.grade} · {p.english} {p.test}
              </p>
              <ul>
                {eligible(e).map((s) => (
                  <li key={s}>{s}</li>
                ))}
                <li>
                  Verify grades and prerequisite credits against the current
                  call.
                </li>
              </ul>
              <div className="box">
                <h4>Next action</h4>
                <p>{app(e).action || e.next}</p>
                {!app(e).status ? (
                  <button
                    className="primary"
                    onClick={() =>
                      patch(e, { saved: true, status: "Preparing" })
                    }
                  >
                    Start tracking
                  </button>
                ) : (
                  <>
                    <div className="form">
                      <label className="field">
                        Application status{status(e)}
                      </label>
                      <Field
                        title="My deadline"
                        type="date"
                        v={app(e).due}
                        change={(due) => patch(e, { due })}
                      />
                    </div>
                    <Field
                      title="My next action"
                      v={app(e).action}
                      change={(action) => patch(e, { action })}
                    />
                    <label className="field">
                      Decision and notes
                      <textarea
                        value={app(e).notes || ""}
                        onChange={(ev) => patch(e, { notes: ev.target.value })}
                      />
                    </label>
                  </>
                )}
              </div>
              <h4>Document checklist · {progress(e)}</h4>
              <p>
                Suggested starting list. Confirm exact requirements before
                submitting. Checking an item starts tracking.
              </p>
              {tasks(e).map((i) => (
                <label key={i} className="check">
                  <input
                    type="checkbox"
                    checked={!!app(e).done?.includes(i)}
                    onChange={() => tick(e, i)}
                  />
                  {documentName(i)}
                  {ready.includes(i) && <small className="green">Ready</small>}
                </label>
              ))}
            </>
          )}
          {modal === "Compare" && (
            <div className="scroll">
              <table>
                <tbody>
                  {Object.entries({
                    Opportunity: (b) => header(b),
                    Degree: (b) => b.degree,
                    Funding: (b) => b.fund + " · " + b.coverage,
                    "Application fee": (b) => b.fee,
                    Language: (b) => b.lang,
                    Deadline: (b) => dateText(date(b)),
                    Career: (b) => b.career,
                    Conditions: (b) => b.rules,
                    "Profile checks": (b) =>
                      eligible(b).join(" ") || "Verify program rules",
                    Documents: (b) => tasks(b).map(documentName).join(", "),
                    Status: status,
                    "Next action": (b) => app(b).action || b.next,
                    Provider: (b) => (
                      <a href={b.url} target="_blank" rel="noreferrer">
                        Official page
                      </a>
                    ),
                  }).map(([n, fn]) => (
                    <tr key={n}>
                      <th>{n}</th>
                      {comp
                        .filter((i) => lookup.has(i))
                        .map((i) => (
                          <td key={i}>{fn(lookup.get(i))}</td>
                        ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </dialog>
    </>
  );
}
