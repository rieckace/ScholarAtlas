import { env } from "cloudflare:workers";
export function permitted(request: Request, kind: "OWNER" | "JOB") {
  const expected = (env as unknown as Record<string, string>)[
    "ATLAS_" + kind + "_KEY"
  ];
  const supplied = request.headers
    .get("Authorization")
    ?.replace(/^Bearer /, "");
  if (!expected || expected.length < 32 || !supplied) return false;
  const enc = new TextEncoder(),
    a = enc.encode(supplied),
    b = enc.encode(expected);
  return a.length === b.length && crypto.subtle.timingSafeEqual(a, b);
}
