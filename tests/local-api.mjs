// Use only with an isolated local D1 database. No remote URL is accepted.
import assert from "node:assert/strict";
import { initial } from "../app/defaults.ts";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readFileSync } from "node:fs";
const origin = "http://localhost";
const key = crypto.randomUUID(),
  job = crypto.randomUUID();
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    scriptPath: ".check/worker.js",
    compatibilityDate: "2026-05-10",
    d1Databases: ["DB"],
    bindings: { ATLAS_OWNER_KEY: key, ATLAS_JOB_KEY: job },
  }),
);
try {
  const db = await mf.getD1Database("DB");
  await db.exec(readFileSync("migrations/0001_init.sql", "utf8"));
  const call = (path, token, body) =>
    mf.dispatchFetch(origin + "/api/" + path, {
      method: body ? (path === "state" ? "PUT" : "POST") : "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  const data = JSON.stringify(initial);
  assert.deepEqual(await (await call("auth/config")).json(), {
    publishableKey: null,
  });
  assert.equal((await call("account", key)).status, 503);
  assert.deepEqual(await (await call("state")).json(), { guest: true });
  assert.equal((await call("state", job, { rev: 0, data })).status, 403);
  assert.equal((await call("job", key, {})).status, 403);
  const workspace = await (await call("state", key)).json();
  assert.equal(workspace.rev, 0, "Use a fresh local test database");
  assert.equal((await call("state", key, { rev: 0, data })).status, 200);
  assert.equal((await call("state", key, { rev: 0, data })).status, 409);
  assert.equal((await (await call("state", key)).json()).rev, 1);
  const award = {
    name: "Local test",
    url: "https://example.org/test",
    coverage: "Test only",
    provider: "Test",
    country: "Test",
  };
  const response = await call("job", job, {
    action: "publish",
    reports: [],
    awards: [award, award],
  });
  assert.equal(response.status, 200);
  const result = await response.json();
  const feed = await (await call("watch")).json();
  assert.equal(feed.batch, result.batch);
  assert.equal(feed.items.length, 1);
  assert.equal((await call("discover?key=9999")).status, 400);

  const reviewed = JSON.parse(readFileSync("scripts/reviewed.json", "utf8"));
  const publish = (awards) =>
    call("job", job, { action: "publish", reports: [], awards });
  for (let pass = 0; pass < 2; pass++) {
    const batch = await (await publish(reviewed)).json();
    const saved = await (await call("watch")).json();
    assert.equal(saved.batch, batch.batch);
    assert.equal(saved.items.length, reviewed.length + 1);
    for (const record of reviewed) {
      const stored = saved.items.find((item) => item.url === record.url);
      assert.equal(stored.more, record.more);
      assert.equal(stored.reviewedOn, record.reviewedOn);
      assert.equal(stored.date, record.date);
      assert.deepEqual(stored.citizenships, record.citizenships || []);
    }
  }
  for (const invalid of [
    { more: "javascript:alert(1)" },
    { reviewedOn: "2026-02-30" },
    { citizenships: "India" },
  ]) {
    assert.equal((await publish([{ ...award, ...invalid }])).status, 400);
  }
  console.log(
    "Passed owner isolation, conflicting saves, feed publishing, deduplication and invalid source tests.",
  );
} finally {
  await mf.dispose();
}
