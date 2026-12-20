import { extract } from "../../extract";
import { sources, extraPages } from "../../sources";
const extra: Record<number, number[]> = {
  2: [40],
  10: [30, 37, 38],
  11: [31],
  13: [39],
  18: [37],
};
async function read(url: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(url, {
      redirect: "manual",
      signal: controller.signal,
      headers: {
        Accept: "text/html",
        "Accept-Language": "en",
        "User-Agent": "ScholarAtlas/1.0 (scholarship directory reader)",
      },
    });
    if (!res.ok) {
      res.body?.cancel();
      throw Error("HTTP " + res.status);
    }
    if (!res.headers.get("content-type")?.includes("html"))
      throw Error("Unexpected format");
    const html = await res.text();
    if (
      /<title>\s*(?:Just a moment|Access denied|Request rejected)/i.test(html)
    )
      throw Error("Access restricted");
    return html;
  } finally {
    clearTimeout(timer);
  }
}
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const key = Number(params.get("key")),
    page = Number(params.get("page"));
  const source = sources.find((s) => s.key === key);
  if (
    !source ||
    !Number.isInteger(page) ||
    page < 0 ||
    page > (key === 18 ? 9 : 0)
  )
    return new Response(null, { status: 400 });
  const url = source.url + (page ? "?page=" + page : "");
  let items: any[] = [],
    warning = "",
    problem = "";
  try {
    const [raw, others] = await Promise.all([
      read(url),
      Promise.all(
        (extra[key] || []).map(async (k) => [
          k,
          await read(extraPages[k]).catch(() => {
            warning = "Some supporting pages unavailable";
            return "";
          }),
        ]),
      ),
    ]);
    items = extract(key, raw, Object.fromEntries(others), page);
    if (!items.length) problem = "No matching listings parsed";
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    problem = /^(HTTP \d+|Access restricted|Unexpected format)$/.test(message)
      ? message
      : /abort/i.test(message)
        ? "Timeout"
        : "Source unavailable";
  }
  return Response.json(
    { items, warning, problem, url, checked: new Date().toISOString() },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
