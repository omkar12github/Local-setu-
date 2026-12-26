import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {districts} from "../frontend/src/state/districts.js";
import {loadDistrict,matches} from "../frontend/src/pages/directory.mjs";
const source = readFileSync(new URL("../backend/core/districts.py",import.meta.url),"utf8");
const backend = [...source.matchAll(/^\s*"([^"]+)",/gm)].map(m=>m[1]);
assert.deepEqual(districts,backend);
assert.equal(districts.length,24);
assert.equal(new Set(districts).size,24);
assert.ok(districts.includes("Palamu") && districts.includes("Garhwa"));
const rows=districts.map(district=>({district,business_name:"Book Shop"}));
globalThis.fetch=async()=>Response.json(rows);
assert.equal((await loadDistrict("/api","")).length,24);
for (const d of districts) {
  assert.ok(d.length <= 20);
  const items=await loadDistrict("/api",d);
  assert.equal(items.length,1);
  assert.equal(matches(items,d+" shop")[0].district,d);
}
console.log("PASS - 24 districts, statewide and individual directory filters");
