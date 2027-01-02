import test from "node:test";

import assert from "node:assert/strict";

import {
  preparePlans,
  currentOffer,
  bestOffer,
  countdownParts,
} from "./offerClock.mjs";


const now = Date.parse("2027-01-02T10:00:00Z");

const server = new Date(now).toISOString();

function sample(extra = {}) {

  return {
    code: "premium",
    registration_price: "999.00",
    offer: {
      percentage: 70,
      original_price: "999.00",
      final_price: "299.70",
      savings: "699.30",
      starts_at: "2027-01-01T10:00:00Z",
      ends_at: "2027-01-03T10:00:00Z",
      show_registration_banner: true,
      offer_version: "sample-version",
      ...extra,
    },
  };

}


test("Active festival offer is available", () => {

  const plans = preparePlans(
    [sample()],
    server,
    now
  );

  assert.equal(
    currentOffer(plans[0], now).percentage,
    70
  );

});


test("Expired offer is removed", () => {

  const plans = preparePlans(
    [sample({
      ends_at: "2027-01-01T11:00:00Z"
    })],
    server,
    now
  );

  assert.equal(plans[0].offer, null);

});


test("Future offer is hidden", () => {

  const plans = preparePlans(
    [sample({
      starts_at: "2027-01-03T09:00:00Z"
    })],
    server,
    now
  );

  assert.equal(plans[0].offer, null);

});


test("Offer expires while page remains open", () => {

  const plans = preparePlans(
    [sample()],
    server,
    now
  );

  assert.equal(
    currentOffer(plans[0], now + 86400000),
    null
  );

});


test("Server time compensates for device clock difference", () => {

  const deviceTime = now + 3600000;

  const plans = preparePlans(
    [sample()],
    server,
    deviceTime
  );

  assert.equal(
    plans[0].offer.localExpiry,
    deviceTime + 86400000
  );

});


test("Disabled banner is excluded", () => {

  const plans = preparePlans(
    [sample({
      show_registration_banner: false
    })],
    server,
    now
  );

  assert.equal(bestOffer(plans, now), null);

});


test("Highest eligible discount is selected", () => {

  const plans = preparePlans([
    sample(),
    sample({
      percentage: 90,
      final_price: "99.90",
      savings: "899.10"
    }),
  ], server, now);

  assert.equal(
    bestOffer(plans, now).offer.percentage,
    90
  );

});


test("100 percent discount is supported", () => {

  const plans = preparePlans([
    sample({
      percentage: 100,
      final_price: "0.00",
      savings: "999.00"
    }),
  ], server, now);

  assert.equal(
    plans[0].offer.final_price,
    "0.00"
  );

});


test("Invalid price is rejected", () => {

  const plans = preparePlans([
    sample({
      final_price: "-10.00"
    }),
  ], server, now);

  assert.equal(plans[0].offer, null);

});


test("Countdown calculates correctly", () => {

  const expiry = now + (
    2 * 86400 +
    14 * 3600 +
    35 * 60 +
    22
  ) * 1000;

  assert.deepEqual(
    countdownParts(expiry, now),
    {
      days: 2,
      hours: 14,
      minutes: 35,
      seconds: 22,
      expired: false,
    }
  );

});


test("Countdown never becomes negative", () => {

  const result = countdownParts(
    now - 5000,
    now
  );

  assert.equal(result.expired, true);

  assert.equal(result.seconds, 0);

});
