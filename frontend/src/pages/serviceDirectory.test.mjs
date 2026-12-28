import test from "node:test";
import assert from "node:assert/strict";
import { directories, serviceOptions } from "./serviceDirectory.mjs";

test("each directory supports English and Hindi keyword matches", () => {
  for (const [slug, english, hindi] of [
    ["food", "Restaurant", "ढाबा"], ["healthcare", "Dental clinic", "क्लिनिक"],
    ["education", "School", "विद्यालय"], ["transport", "Cab", "टैक्सी"],
    ["services", "Electrical", "बिजली"]
  ]) {
    const rows = [{ name: english.toUpperCase(), location: "Ranchi" },
      { details: hindi, location: " Ranchi " }, { name: "Other" }];
    const { groups, towns } = serviceOptions(directories[slug], rows);
    assert.deepEqual(groups[0].members, rows.slice(0, 2));
    assert.deepEqual(towns, ["Ranchi"]);
    assert.equal(rows.length, 3);
  }
});

test("business is not a bus and missing fields do not break the directory", () => {
  const { groups } = serviceOptions(directories.transport, [{ name: "Local Business" }, {}]);
  assert.ok(groups.every(group => !group.members.length));
  assert.deepEqual(serviceOptions(directories.transport, []).towns, []);
});
