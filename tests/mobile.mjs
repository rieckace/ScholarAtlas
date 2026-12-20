import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { watchLaunch } from "../app/mobile.ts";

test("refresh on launch, resume, reconnect and date changes, then release listeners", () => {
  const win = new EventTarget(),
    doc = new EventTarget();
  let wake,
    tick,
    queued,
    today = "2026-12-20";
  const calls = [];
  Object.assign(win, {
    launchQueue: {
      setConsumer(fn) {
        wake = fn;
      },
    },
    setTimeout(fn) {
      assert.equal(queued, undefined);
      queued = fn;
      return 1;
    },
    clearTimeout() {
      queued = undefined;
    },
    setInterval(fn) {
      tick = fn;
      return 2;
    },
    clearInterval() {
      tick = undefined;
    },
  });
  const flush = () => {
    const fn = queued;
    queued = undefined;
    fn();
  };
  const stop = watchLaunch(
    win,
    doc,
    () => today,
    (v) => calls.push(v),
  );
  flush();
  doc.hidden = true;
  doc.dispatchEvent(new Event("visibilitychange"));
  assert.equal(queued, undefined);
  doc.hidden = false;
  doc.dispatchEvent(new Event("visibilitychange"));
  win.dispatchEvent(new Event("focus"));
  wake();
  flush();
  win.dispatchEvent(new Event("online"));
  flush();
  today = "2026-12-21";
  tick();
  flush();
  win.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
  flush();
  assert.deepEqual(calls, [false, false, true, true, false]);
  stop();
  wake();
  win.dispatchEvent(new Event("online"));
  assert.equal(queued, undefined);
  assert.equal(tick, undefined);
});

test("manifest and installation icons are packaged at the expected sizes", () => {
  const manifest = JSON.parse(
    readFileSync("public/manifest.webmanifest", "utf8"),
  );
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "/");
  for (const size of [180, 192, 512]) {
    const src = "/atlas-" + size + ".png";
    if (size !== 180)
      assert(
        manifest.icons.some(
          (icon) => icon.src === src && icon.sizes === size + "x" + size,
        ),
      );
    const png = readFileSync("public" + src);
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }
});
