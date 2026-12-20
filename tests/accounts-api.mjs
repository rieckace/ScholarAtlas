import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { SignJWT, generateKeyPair, exportJWK } from "jose";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initial } from "../app/defaults.ts";
const { publicKey, privateKey } = await generateKeyPair("RS256");
const host = "bright-rabbit-21.clerk.accounts.dev",
  origin = "http://localhost:8787";
const key = "pk_test_" + Buffer.from(host + "$").toString("base64");
const owner = crypto.randomUUID(),
  job = crypto.randomUUID();
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    scriptPath: ".check/worker.js",
    compatibilityDate: "2026-05-10",
    d1Databases: ["DB"],
    outboundService: async (request) => {
      assert.equal(request.url, "https://" + host + "/.well-known/jwks.json");
      return Response.json({
        keys: [
          {
            ...(await exportJWK(publicKey)),
            kid: "fixture",
            alg: "RS256",
            use: "sig",
          },
        ],
      });
    },
    bindings: {
      CLERK_PUBLISHABLE_KEY: key,
      ATLAS_OWNER_KEY: owner,
      ATLAS_JOB_KEY: job,
    },
  }),
);
try {
  const db = await mf.getD1Database("DB");
  await db.exec(readFileSync("migrations/0001_init.sql", "utf8"));
  const data = JSON.stringify({
    ...initial,
    p: { ...initial.p, name: "Private A" },
  });
  const call = (token, sid, body, path = "account", source = origin) =>
    mf.dispatchFetch(origin + "/api/" + path, {
      method: body ? "PUT" : "GET",
      headers: {
        "X-Atlas-Session": sid,
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
        Origin: source,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  assert.equal((await call(owner, "", { rev: 0, data }, "state")).status, 200);
  await db.exec(readFileSync("migrations/0002_accounts.sql", "utf8"));
  assert.deepEqual(
    await (await mf.dispatchFetch(origin + "/api/auth/config")).json(),
    { publishableKey: key },
  );
  assert.equal(
    (
      await (
        await mf.dispatchFetch(
          "https://scholaratlas.rikeshyadav.com.np/api/auth/config",
        )
      ).json()
    ).publishableKey,
    null,
  );
  const now = Math.floor(Date.now() / 1000);
  const sign = (claims = {}) =>
    new SignJWT({
      iss: "https://" + host,
      sub: "user_A",
      sid: "sess_A",
      azp: origin,
      iat: now,
      nbf: now - 5,
      exp: now + 60,
      sts: "active",
      ...claims,
    })
      .setProtectedHeader({ alg: "RS256", kid: "fixture" })
      .sign(privateKey);
  const a = await sign(),
    b = await sign({ sub: "user_B", sid: "sess_B" });
  for (const claims of [
    { iss: "https://other.invalid" },
    { azp: "https://other.invalid" },
    { exp: now - 30 },
    { nbf: now + 60 },
    { sts: "pending" },
    { sid: "sess_B" },
    { sub: "" },
  ]) {
    assert.equal((await call(await sign(claims), "sess_A")).status, 401);
  }
  for (const token of [owner, job, "", a.slice(0, -10) + "invalid"])
    assert.equal((await call(token, "sess_A")).status, 401);
  assert.equal(
    (
      await call(
        a,
        "sess_A",
        { rev: 0, data },
        "account",
        "https://other.invalid",
      )
    ).status,
    403,
  );
  assert.equal(
    (await call(a, "sess_A", { rev: 0, data }, "state")).status,
    403,
  );
  assert.equal((await (await call(a, "sess_A")).json()).rev, 0);
  assert.equal((await call(a, "sess_A", { rev: 0, data: "{}" })).status, 400);
  assert.equal((await call(a, "sess_A", { rev: 0, data })).status, 200);
  assert.equal((await call(a, "sess_A", { rev: 0, data })).status, 409);
  assert.equal((await call(b, "sess_A", { rev: 1, data })).status, 401);
  assert.deepEqual(await (await call(b, "sess_B")).json(), {
    rev: 0,
    data: JSON.stringify(initial),
  });
  assert.equal((await call(b, "sess_B", { rev: 1, data })).status, 409);
  assert.equal(
    (
      await call(b, "sess_B", {
        rev: 0,
        data: JSON.stringify(initial),
        subject: "user_A",
      })
    ).status,
    200,
  );
  assert.deepEqual(await (await call(a, "sess_A")).json(), { rev: 1, data });
  assert.equal((await call(a, "sess_A", { rev: 1, data })).status, 200);
  assert.equal((await call(a, "sess_A", { rev: 1, data })).status, 409);
  assert.equal((await (await call(b, "sess_B")).json()).rev, 1);
  assert.deepEqual(await (await call(owner, "", null, "state")).json(), {
    id: 1,
    rev: 1,
    data,
  });
  console.log(
    "Account isolation, session checks, owner migration and conflict tests passed.",
  );
} finally {
  await mf.dispose();
}
