import test from "node:test";
import assert from "node:assert/strict";

import {
  registrationQuote,
  selectionFromQuote,
  verifySelection,
  registrationPayload,
  registrationCountdown,
} from "./registrationQuote.mjs";

const now = 1000000;

function premium() {
  return {
    name: "Premium",
    code: "premium",
    registration_price: "999.00",
    plan_version: "plan-v1",

    offer: {
      headline: "New Year Mega Offer",
      festival: "Happy New Year",
      offer_version: "offer-v1",
      percentage: 70,
      original_price: "999.00",
      final_price: "299.70",
      savings: "699.30",
      localExpiry: now + 60000,
      show_countdown: true,
    },
  };
}

test("Standard registration price", () => {
  const plan = premium();
  plan.offer = null;

  const quote = registrationQuote(plan, now);

  assert.equal(quote.finalPrice, 999);
  assert.equal(quote.discounted, false);
});

test("Festival registration discount", () => {
  const quote = registrationQuote(premium(), now);

  assert.equal(quote.finalPrice, 299.70);
  assert.equal(quote.originalPrice, 999);
  assert.equal(quote.savings, 699.30);
  assert.equal(quote.percentage, 70);
});

test("Free festival registration", () => {
  const plan = premium();

  plan.offer.percentage = 100;
  plan.offer.final_price = "0.00";
  plan.offer.savings = "999.00";

  const quote = registrationQuote(plan, now);

  assert.equal(quote.finalPrice, 0);
  assert.equal(quote.discounted, true);
});

test("Expired offer requires confirmation", () => {
  const plan = premium();

  const selection = selectionFromQuote(
    registrationQuote(plan, now)
  );

  const result = verifySelection(
    [plan],
    selection,
    now + 60001
  );

  assert.equal(result.valid, false);
  assert.equal(result.status, "offer_changed");
});

test("Disabled offer cannot be submitted", () => {
  const plan = premium();

  const selection = selectionFromQuote(
    registrationQuote(plan, now)
  );

  plan.offer = null;

  const result = verifySelection(
    [plan], selection, now
  );

  assert.equal(result.valid, false);
});

test("Modified plan requires reselection", () => {
  const plan = premium();

  const selection = selectionFromQuote(
    registrationQuote(plan, now)
  );

  plan.plan_version = "plan-v2";

  assert.equal(
    verifySelection(
      [plan], selection, now
    ).status,
    "price_changed"
  );
});

test("Modified offer requires reselection", () => {
  const plan = premium();

  const selection = selectionFromQuote(
    registrationQuote(plan, now)
  );

  plan.offer.offer_version = "offer-v2";

  assert.equal(
    verifySelection(
      [plan], selection, now
    ).status,
    "offer_changed"
  );
});

test("Unavailable plan rejected", () => {
  const selection = selectionFromQuote(
    registrationQuote(premium(), now)
  );

  assert.equal(
    verifySelection([], selection, now).valid,
    false
  );
});

test("Registration without plan remains available", () => {
  const result = verifySelection([], null, now);

  assert.equal(result.valid, true);
  assert.deepEqual(registrationPayload(result), {});
});

test("Invalid discount amount rejected", () => {
  const plan = premium();

  plan.offer.final_price = "-1";

  assert.equal(
    registrationQuote(plan, now),
    null
  );
});

test("Inconsistent savings rejected", () => {
  const plan = premium();

  plan.offer.savings = "100.00";

  assert.equal(
    registrationQuote(plan, now),
    null
  );
});

test("Only plan and offer identifiers submitted", () => {
  const plan = premium();

  const selection = selectionFromQuote(
    registrationQuote(plan, now)
  );

  const result = verifySelection(
    [plan], selection, now
  );

  assert.deepEqual(
    registrationPayload(result),
    {
      plan_code: "premium",
      plan_version: "plan-v1",
      offer_version: "offer-v1",
    }
  );
});

test("Invalid selections cannot produce payload", () => {
  assert.throws(() =>
    registrationPayload({ valid: false })
  );
});

test("Countdown calculation", () => {
  assert.equal(
    registrationCountdown(now + 60000, now),
    "00d 00h 01m 00s"
  );
});

test("Expired countdown disappears", () => {
  assert.equal(
    registrationCountdown(now, now),
    null
  );
});

test("New offer requires explicit confirmation", () => {
  const plan = premium();

  const selection = {
    code: "premium",
    planVersion: "plan-v1",
    offerVersion: "",
  };

  assert.equal(
    verifySelection(
      [plan], selection, now
    ).valid,
    false
  );
});
