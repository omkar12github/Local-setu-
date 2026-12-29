import test from "node:test";
import assert from "node:assert/strict";
import { sharedRead } from "./sharedRead.mjs";

test("SEO and listing share a request, with independent cancellation", async () => {
  let calls = 0;
  const read = sharedRead((key, signal) => {
    calls++;
    assert.equal(signal.aborted, false);
    return key;
  });
  const controller = new AbortController();
  const seo = read("42", controller.signal);
  const page = read("42");
  controller.abort();
  await assert.rejects(seo, { name: "AbortError" });
  assert.equal(await page, "42");
  assert.equal(calls, 1);
  await read("42");
  assert.equal(calls, 2);
});

test("cached district data expires and can be invalidated", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: 100 });
  let calls = 0;
  const read = sharedRead(() => ++calls, 60000);
  assert.equal(await read("all"), 1);
  assert.equal(await read("all"), 1);
  t.mock.timers.tick(60001);
  assert.equal(await read("all"), 2);
  read.clear();
  assert.equal(await read("all"), 3);
});

test("failed requests and abandoned reads can retry", async () => {
  let calls = 0;
  const read = sharedRead(() => {
    if (++calls === 1) throw new Error("offline");
    return calls;
  }, 60000);
  const controller = new AbortController();
  const abandoned = read("all", controller.signal);
  controller.abort();
  await assert.rejects(abandoned, { name: "AbortError" });
  await assert.rejects(read("all"), /offline/);
  assert.equal(await read("all"), 2);
});

test("older responses cannot refill the cache after an edit", async () => {
  let finish;
  const read = sharedRead(() => new Promise(resolve => { finish = resolve; }), 60000);
  const before = read("all");
  await Promise.resolve();
  const old = finish;
  read.clear();
  const after = read("all");
  await Promise.resolve();
  finish("new");
  await after;
  old("old");
  await before;
  assert.equal(await read("all"), "new");
});
