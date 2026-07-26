import { describe, it, expect, beforeEach } from "vitest";
import {
  createItem,
  createReservation,
  getItem,
  uniqueName,
} from "./helpers/client.js";
import { step, note, expectation, resetSteps } from "./helpers/log.js";

/**
 * The core thing Section 13 evaluates: "prevents overselling when requests
 * overlap." Stock is limited on purpose so that not everyone can win, then
 * we fire every request at once (Promise.all - no artificial stagger) and
 * check the outcome AFTER the dust settles.
 *
 * NOTE: reservations.service.ts currently checks quantity_available with a
 * separate SELECT before its UPDATE, and items.repository.ts's
 * reserveQuantity does an unconditional `SET quantity_available =
 * quantity_available - $2` with no `WHERE quantity_available >= $2` guard.
 * Under Postgres's default READ COMMITTED isolation, two concurrent
 * transactions can both read the same quantity_available before either
 * commits its write - so this suite is expected to catch overselling /
 * a negative quantity_available against current code.
 */
describe("Concurrency: prevents overselling under racing requests", () => {
  beforeEach(() => resetSteps());

  it("only lets total confirmed reservations reach the available stock, never past it", async () => {
    const stock = 5;
    const contenders = 10; // 10 customers racing for 5 units, 1 unit each

    note(`Creating item with only ${stock} units in stock`);
    const itemRes = await createItem(stock, "hot-item");
    step("POST /v1/items", { status: itemRes.status, body: itemRes.body });
    const itemId = itemRes.body.id as string;

    note(
      `Firing ${contenders} concurrent reservation requests for 1 unit each, no stagger`,
    );
    const customerIds = Array.from({ length: contenders }, (_, i) =>
      uniqueName(`race-customer-${i}`),
    );

    const responses = await Promise.all(
      customerIds.map((customerId) => createReservation(itemId, 1, customerId)),
    );

    responses.forEach((res, i) => {
      step(`Response for ${customerIds[i]}`, {
        status: res.status,
        body: res.body,
      });
    });

    const succeeded = responses.filter((r) => r.status === 201);
    const rejected = responses.filter((r) => r.status === 409);

    note("Tallying results");
    console.log(
      `  succeeded: ${succeeded.length}, rejected(409): ${rejected.length}, other: ${responses.length - succeeded.length - rejected.length}`,
    );

    expect(rejected.length + succeeded.length).toBe(contenders);
    expect(succeeded.length).toBe(stock);
    expectation(`exactly ${stock} of ${contenders} requests succeeded`);

    const itemAfter = await getItem(itemId);
    step("GET /v1/items/:id (final state)", {
      status: itemAfter.status,
      body: itemAfter.body,
    });

    expect(itemAfter.body.quantity_available).toBeGreaterThanOrEqual(0);
    expect(itemAfter.body.quantity_available).toBe(0);
    expect(itemAfter.body.quantity_held).toBe(stock);
    expectation(
      `quantity_available=0 (never negative), quantity_held=${stock} - no oversell`,
    );
  });

  it("never lets available quantity go negative even with wildly over-subscribed demand", async () => {
    const stock = 3;
    const contenders = 20; // 20 customers racing for 3 units

    note(`Creating item with only ${stock} units, 20 customers racing for it`);
    const itemRes = await createItem(stock, "flash-sale-item");
    step("POST /v1/items", { status: itemRes.status, body: itemRes.body });
    const itemId = itemRes.body.id as string;

    const customerIds = Array.from({ length: contenders }, (_, i) =>
      uniqueName(`flash-customer-${i}`),
    );

    note(`Firing all ${contenders} requests simultaneously`);
    const responses = await Promise.all(
      customerIds.map((customerId) => createReservation(itemId, 1, customerId)),
    );

    const succeeded = responses.filter((r) => r.status === 201).length;
    step("Outcome tally", {
      succeeded,
      rejected: responses.length - succeeded,
    });

    expect(succeeded).toBe(stock);

    const itemAfter = await getItem(itemId);
    step("GET /v1/items/:id (final state)", {
      status: itemAfter.status,
      body: itemAfter.body,
    });

    expect(itemAfter.body.quantity_available).toBe(0);
    expectation("quantity_available settled at exactly 0, never dipped below");
  });
});
