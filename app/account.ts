import { env } from "cloudflare:workers";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { parsePublishableKey } from "@clerk/shared/keys";
import { initial } from "./defaults";

const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const object = (x: unknown) =>
  !!x && typeof x === "object" && !Array.isArray(x);
let cached:
  | { issuer: string; key: ReturnType<typeof createRemoteJWKSet> }
  | undefined;
function configuration(url: URL) {
  const { CLERK_PUBLISHABLE_KEY: pk, DB } = env as unknown as {
    CLERK_PUBLISHABLE_KEY?: string;
    DB: D1Database;
  };
  if (!pk) return null;
  try {
    const parsed = parsePublishableKey(pk);
    if (!parsed) return null;
    if (parsed.instanceType === "development") {
      if (!["localhost", "127.0.0.1"].includes(url.hostname)) return null;
    } else if (url.origin !== "https://scholaratlas.rikeshyadav.com.np")
      return null;
    // Trust only the instance configured on the Worker. Never follow a token-supplied URL.
    if (!/^[a-z0-9.-]+$/i.test(parsed.frontendApi)) return null;
    const issuer = "https://" + parsed.frontendApi;
    if (cached?.issuer !== issuer)
      cached = {
        issuer,
        key: createRemoteJWKSet(new URL(issuer + "/.well-known/jwks.json")),
      };
    return { pk, ...cached, DB };
  } catch {
    return null;
  }
}
export async function account(request: Request) {
  const url = new URL(request.url),
    config = configuration(url);
  if (url.pathname === "/api/auth/config")
    return reply({ publishableKey: config?.pk ?? null });
  if (!config) return reply({}, 503);
  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) return reply({}, 403);
  const token = request.headers
    .get("Authorization")
    ?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return reply({}, 401);
  const { DB, key, issuer } = config;
  let subject: string;
  try {
    const { payload: p } = await jwtVerify(token, key, {
      algorithms: ["RS256"],
      issuer,
      requiredClaims: ["exp", "iat", "nbf", "sub", "sid", "azp"],
      clockTolerance: 5,
    });
    if (
      !p.sub?.startsWith("user_") ||
      typeof p.sid !== "string" ||
      !p.sid.startsWith("sess_") ||
      p.sid !== request.headers.get("X-Atlas-Session") ||
      p.azp !== url.origin ||
      p.act ||
      p.sts === "pending" ||
      typeof p.iat !== "number" ||
      p.iat > Date.now() / 1000 + 5
    )
      return reply({}, 401);
    subject = p.sub;
  } catch {
    return reply({}, 401);
  }
  const id = "SELECT id FROM accounts WHERE issuer=? AND subject=?";
  if (request.method === "GET") {
    const row = await DB.prepare(
      "SELECT rev,data FROM account_workspaces WHERE account_id=(" + id + ")",
    )
      .bind(issuer, subject)
      .first();
    return reply(row ?? { rev: 0, data: JSON.stringify(initial) });
  }
  if (
    request.headers.get("Content-Type") !== "application/json" ||
    Number(request.headers.get("Content-Length")) > 2000000
  )
    return reply({}, 400);
  const { rev, data } = (await request.json<any>()) ?? {};
  if (
    !Number.isSafeInteger(rev) ||
    rev < 0 ||
    typeof data !== "string" ||
    data.length > 500000
  )
    return reply({}, 400);
  const d = JSON.parse(data);
  if (
    !object(d?.p) ||
    !object(d.apps) ||
    ![d.ready, d.extra, d.custom].every(Array.isArray)
  )
    return reply({}, 400);
  if (rev === 0)
    await DB.prepare(
      "INSERT OR IGNORE INTO accounts(id,issuer,subject) VALUES(?,?,?)",
    )
      .bind(crypto.randomUUID(), issuer, subject)
      .run();
  const result =
    rev === 0
      ? await DB.prepare(
          "INSERT INTO account_workspaces(account_id,data) VALUES ((" +
            id +
            "),?) ON CONFLICT(account_id) DO NOTHING",
        )
          .bind(issuer, subject, data)
          .run()
      : await DB.prepare(
          "UPDATE account_workspaces SET data=?,rev=rev+1,updated_at=CURRENT_TIMESTAMP WHERE account_id=(" +
            id +
            ") AND rev=?",
        )
          .bind(data, issuer, subject, rev)
          .run();
  return result.meta.changes === 1 ? reply({ rev: rev + 1 }) : reply({}, 409);
}
