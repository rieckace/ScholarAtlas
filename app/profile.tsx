import React, { useState, useRef, useEffect } from "react";
import {
  UserRound,
  GraduationCap,
  Globe,
  Wallet,
  ChevronRight,
  ChevronLeft,
  Check,
  Camera,
  Download,
  Plus,
  X,
  Search,
} from "lucide-react";
import { Avatar, PhotoEditor } from "./photo";
import { profileCountries, regions, normal } from "./places";
import "./profile.css";
type Draft = Record<string, any>;
const sections = [
  { title: "Personal details", icon: UserRound },
  { title: "Education", icon: GraduationCap },
  { title: "Study preferences", icon: Globe },
  { title: "Funding & budget", icon: Wallet },
];
const fields = [
  "Computer Science",
  "Engineering",
  "Data Science",
  "Business Administration",
  "Biology",
  "Economics",
  "Mathematics",
  "Physics",
  "Public Policy",
  "Medicine",
  "Law",
  "Psychology",
  "Environmental Science",
];
const join = (...parts: string[]) => parts.filter(Boolean).join(" · ");
export default function Profile({
  account,
  photo,
  onPhoto,
  draft: d,
  setDraft,
  careers,
  save,
  download,
  guest,
}: Draft) {
  const [page, go] = useState(-1);
  const [query, search] = useState("");
  const [customFee, customize] = useState(
    !["", "0", "25", "50", "100"].includes(d.fee ?? ""),
  );
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const dialog = root.current?.closest("dialog");
    if (dialog) dialog.scrollTop = 0;
    root.current?.focus({ preventScroll: true });
  }, [page]);
  const set = (k: string, v: string) =>
    setDraft((old: Draft) => ({ ...old, [k]: v }));
  const places: string[] = (d.countries || "")
    .split(",")
    .map((s: string) => s.trim())
    .filter(Boolean);
  const selected = (s: string) => places.some((x) => normal(x) === normal(s));
  function toggle(s: string) {
    set(
      "countries",
      (selected(s)
        ? places.filter((x) => normal(x) !== normal(s))
        : [...places, s]
      ).join(", "),
    );
    search("");
  }
  const choices = (k: string, label: string, items: (string | string[])[]) => (
    <fieldset className="prChoice">
      <legend>{label}</legend>
      <div>
        {items.map((item) => {
          const [v, text] = typeof item === "string" ? [item, item] : item;
          const active = d[k] === v && !(k === "fee" && customFee);
          return (
            <button
              key={v}
              type="button"
              aria-pressed={active}
              onClick={() => {
                if (k === "fee") customize(false);
                set(k, v);
              }}
            >
              {active && <Check size={14} />}
              {text}
            </button>
          );
        })}
        {k === "fee" && (
          <button aria-pressed={customFee} onClick={() => customize(true)}>
            Custom
          </button>
        )}
      </div>
    </fieldset>
  );
  const input = (
    k: string,
    title: string,
    placeholder = "",
    type = "text",
    options?: string[],
  ) => (
    <label className="field">
      {title}
      <input
        type={type}
        min={type === "number" ? 0 : undefined}
        placeholder={placeholder}
        list={options ? "pr-" + k : undefined}
        value={d[k] ?? ""}
        onChange={(e) => set(k, e.target.value)}
      />
      {options && (
        <datalist id={"pr-" + k}>
          {options.map((v) => (
            <option value={v} key={v} />
          ))}
        </datalist>
      )}
    </label>
  );
  const summary = [
    join(d.nationality, d.email || d.phone) || "Add your citizenship",
    join(d.field, d.college) || "Add degree details",
    join(
      places.length
        ? places.slice(0, 2).join(", ") +
            (places.length > 2 ? " +" + (places.length - 2) : "")
        : "Worldwide",
      d.career,
    ),
    join(
      d.fund,
      d.fee === "0" ? "No fee" : d.fee ? "Up to $" + d.fee : "",
    ),
  ];
  const Overview = page === -1;
  const countries = profileCountries.filter(
    (c) => !selected(c) && normal(c).includes(normal(query)),
  );
  const suggested = query.trim()
    ? countries.slice(0, 8)
    : ["Japan", "Germany", "United Kingdom", "Canada", "Australia"].filter(
        (c) => !selected(c),
      );
  return (
    <div className="pr" tabIndex={-1} ref={root}>
      {Overview ? (
        <>
          <div className="prBanner">
            <button
              className="prPic"
              aria-label={account ? "Edit profile photo" : "Edit name"}
              onClick={() => go(0)}
            >
              <Avatar name={d.name} url={photo} />
              {account && (
                <span>
                  <Camera size={14} />
                </span>
              )}
            </button>
            <div>
              <strong>{d.name?.trim() || "Your student profile"}</strong>
              <span>
                {join(d.education, d.field) || "Add your academic background"}
              </span>
              <small>
                {account
                  ? "Private account"
                  : guest
                    ? "Guest · Saved on this browser"
                    : "Owner workspace"}
              </small>
            </div>
          </div>
          <div className="prCards">
            {sections.map(({ title, icon: Icon }, i) => (
              <button key={title} aria-label={title} onClick={() => go(i)}>
                <span className="prIcon">
                  <Icon size={20} />
                </span>
                <ChevronRight className="prArrow" size={17} />
                <strong>{title}</strong>
                <small>{summary[i]}</small>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <button className="prBack" onClick={() => go(-1)}>
            <ChevronLeft size={17} />
            Overview
          </button>
          <h3>{sections[page].title}</h3>
          <div key={page} className="prFields">
            {page === 0 && (
              <>
                {account && (
                  <PhotoEditor
                    account={account}
                    name={d.name}
                    url={photo}
                    onSaved={onPhoto}
                  />
                )}
                <div className="form">
                  {input("name", "Full name", "Your name")}
                  {input(
                    "nationality",
                    "Citizenship",
                    "Choose or type a country",
                    "text",
                    profileCountries,
                  )}
                  {account && (
                    <>
                      {input(
                        "email",
                        "Contact email",
                        "name@example.com",
                        "email",
                      )}
                      {input(
                        "phone",
                        "Phone number (optional)",
                        "Include country code",
                        "tel",
                      )}
                    </>
                  )}
                </div>
                {account && (
                  <small>
                    Editing your contact details leaves your sign-in unchanged.
                  </small>
                )}
              </>
            )}
            {page === 1 && (
              <>
                {choices("education", "Academic stage", [
                  "Before final year",
                  "Final year",
                  "Graduated",
                ])}
                <div className="form">
                  {input(
                    "field",
                    "Bachelor’s field",
                    "Select or type a subject",
                    "text",
                    fields,
                  )}
                  {input(
                    "college",
                    "University and country",
                    "University, country",
                  )}
                  {input("grade", "Grade and scale", "e.g. 8.5 / 10")}
                  {input("graduation", "Graduation date", "", "date")}
                </div>
                {choices("english", "English evidence", [
                  ["English-medium degree", "English-medium degree (MOI)"],
                  "IELTS",
                  "TOEFL",
                  "Other",
                  "None yet",
                ])}
                {(d.english !== "None yet" || d.test) &&
                  input("test", "Test score or waiver details", "Optional")}
              </>
            )}
            {page === 2 && (
              <>
                {choices("career", "Career goal", careers)}
                <fieldset className="prChoice">
                  <legend>Destinations</legend>
                  <div>
                    <button
                      aria-pressed={!places.length}
                      onClick={() => {
                        set("countries", "");
                        search("");
                      }}
                    >
                      Worldwide
                    </button>
                    {regions.map((r) => (
                      <button
                        key={r}
                        aria-pressed={selected(r)}
                        onClick={() => toggle(r)}
                      >
                        {selected(r) && <Check size={14} />}
                        {r}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="prDest">
                  {places.length > 0 && (
                    <div className="prSelected">
                      {places.map((s, i) => (
                        <button
                          key={i}
                          aria-label={"Remove " + s}
                          onClick={() => toggle(s)}
                        >
                          {s}
                          <X size={14} />
                        </button>
                      ))}
                    </div>
                  )}
                  <label className="prFind">
                    <Search size={17} />
                    <input
                      aria-label="Find a country"
                      placeholder="Find a country"
                      value={query}
                      onChange={(e) => search(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && suggested.length) {
                          e.preventDefault();
                          toggle(suggested[0]);
                        }
                      }}
                    />
                  </label>
                  <div className="prOptions">
                    {suggested.map((c) => (
                      <button key={c} onClick={() => toggle(c)}>
                        <Plus size={14} />
                        {c}
                      </button>
                    ))}
                    {!suggested.length && query && (
                      <small>No more matches. Try another spelling.</small>
                    )}
                  </div>
                </div>
                {input(
                  "until",
                  "Target application deadline (optional)",
                  "",
                  "date",
                )}
              </>
            )}
            {page === 3 && (
              <>
                {choices("fund", "Preferred funding", [
                  "Full funding",
                  "Tuition-free",
                  "Tuition waiver",
                  "Partial funding",
                  ["Check funding", "Unconfirmed funding"],
                ])}
                {choices("fee", "Maximum application fee (USD)", [
                  ["0", "No fee"],
                  ["25", "$25"],
                  ["50", "$50"],
                  ["100", "$100"],
                  ["", "No limit"],
                ])}
                {customFee &&
                  input("fee", "Custom limit (USD)", "Enter amount", "number")}
                {input(
                  "monthly",
                  "Monthly living budget (USD)",
                  "Optional",
                  "number",
                )}
                <small>
                  Check fees and funding with the provider before applying.
                </small>
              </>
            )}
          </div>
        </>
      )}
      <div className="prFooter">
        {Overview ? (
          <button className="prExport" onClick={download}>
            <Download size={16} />
            Export saved data
          </button>
        ) : (
          <button
            className="prNext"
            onClick={() => go(page === 3 ? -1 : page + 1)}
          >
            {page === 3 ? "Overview" : "Next section"}
            <ChevronRight size={16} />
          </button>
        )}
        <button className="primary" onClick={save}>
          <Check size={16} />
          Save profile
        </button>
      </div>
    </div>
  );
}
