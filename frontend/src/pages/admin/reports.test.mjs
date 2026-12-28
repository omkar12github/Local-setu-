import test from "node:test";
import assert from "node:assert/strict";
import { summarize, selectRows, reportCSV } from "./reports.mjs";

test("reports retain empty districts and count missing or unknown locations once", () => {
  const rows = summarize(["Palamu", "Garhwa"], [{district:null}, {district:"Palamu"}],
    [{district:"Other", status:"pending"}, {district:"Palamu", status:"approved"}]);
  assert.deepEqual(rows.map(r => [r.district, r.users, r.businesses, r.pending, r.approved]),
    [["Palamu",1,1,0,1], ["Garhwa",0,0,0,0], ["Unassigned",1,1,1,0]]);
  assert.deepEqual(selectRows(rows, "", "businesses").map(r => r.district),
    ["Palamu", "Unassigned", "Garhwa"]);
});

test("filtered exports contain only district and totals", () => {
  const rows = summarize(["Palamu","Garhwa"], [], [{district:"Palamu", status:"rejected"}]);
  rows[0].email = "private@example.org";
  assert.equal(reportCSV(selectRows(rows," PAL ","district")),
    "District,Users,Businesses,Pending,Approved,Rejected\r\nPalamu,0,1,0,0,1");
});
