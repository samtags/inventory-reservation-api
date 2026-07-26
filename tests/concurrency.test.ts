import { describe, it, expect, beforeEach } from "vitest";
import {
  createItem,
  createReservation,
  getItem,
  uniqueName,
} from "./helpers/client.js";
import { resetSteps } from "./helpers/log.js";

describe("Concurrency", () => {
  beforeEach(() => resetSteps());

  it("Prevents overselling when request overlap", async () => {
    const stock = 5;
    const contenders = 10;

    console.log(`
Scenario: ${stock} stock items ${contenders} customer racing for it. 
Expectation: 
- ${stock} of ${contenders} requests succeed, ${contenders - stock} requests fail
- Quantity should not be negative
- Quantity held should be equal to stock

    `);

    const itemRes = await createItem(stock, "race-item");
    const itemId = itemRes.body.id as string;

    const itemBefore = await getItem(itemId);
    console.log("\nItem before the race:");
    console.log(
      JSON.stringify(
        {
          id: itemBefore.body.id,
          name: itemBefore.body.name,
          quantity_available: itemBefore.body.quantity_available,
          quantity_held: itemBefore.body.quantity_held,
          quantity_confirmed: itemBefore.body.quantity_confirmed,
        },
        null,
        2,
      ),
    );
    expect(itemBefore.body.quantity_available).toBe(stock);
    expect(itemBefore.body.quantity_held).toBe(0);
    expect(itemBefore.body.quantity_confirmed).toBe(0);

    // Label each contender A, B, C, ... so the race results read like the
    // spec's example output instead of noisy generated customer ids.
    const labels = Array.from({ length: contenders }, (_, i) =>
      String.fromCharCode(65 + i),
    );
    const customerIds = labels.map((label) => uniqueName(`customer-${label}`));

    console.log(`\n${contenders} request started.\n`);

    const responses = await Promise.all(
      customerIds.map((customerId) => createReservation(itemId, 1, customerId)),
    );

    console.log("Race Results:");
    responses.forEach((res, i) => {
      const won = res.status === 201;
      console.log(`Request ${labels[i]}: ${won ? "✅" : "❌"}`);
    });

    const succeeded = responses.filter((r) => r.status === 201).length;
    const failed = responses.length - succeeded;

    const itemAfter = await getItem(itemId);
    console.log("\nItem after the race:");
    console.log(
      JSON.stringify(
        {
          id: itemAfter.body.id,
          name: itemAfter.body.name,
          quantity_available: itemAfter.body.quantity_available,
          quantity_held: itemAfter.body.quantity_held,
          quantity_confirmed: itemAfter.body.quantity_confirmed,
        },
        null,
        2,
      ),
    );

    // Every loser should have been rejected with a conflict, not an
    // unrelated error (validation bug, crash, etc).
    const losers = responses.filter((r) => r.status !== 201);
    losers.forEach((res) => expect(res.status).toBe(409));

    expect(succeeded).toBe(stock);
    expect(failed).toBe(contenders - stock);

    expect(itemAfter.body.quantity_available).toBeGreaterThanOrEqual(0);
    expect(itemAfter.body.quantity_available).toBe(0);
    expect(itemAfter.body.quantity_held).toBe(stock);
    expect(itemAfter.body.quantity_confirmed).toBe(0);

    console.log(`
Summary: 
- ${succeeded} of ${contenders} requests succeed, ${failed} requests fail
- Quantity available is ${itemAfter.body.quantity_available} not negative
- Quantity held is ${itemAfter.body.quantity_held} equal to stock
`);
  });
});
