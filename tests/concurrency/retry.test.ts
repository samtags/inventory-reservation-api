import { it, expect } from "vitest";
import {
  createItem,
  createReservation,
  confirmReservation,
  cancelReservation,
  getItem,
  uniqueName,
} from "../helpers/client.js";

it("Safely handles retry request without double deduction or double release", async () => {
  console.log(`
Scenario: confirm the same reservation twice, then cancel a different reservation twice.
Expectation: 
- 1st confirm succeeds, 2nd confirm (retry) is idempotent - same CONFIRMED state, no double deduction
- 1st cancel succeeds, 2nd cancel (retry) is idempotent - same CANCELLED state, no double release
    `);

  const stock = 10;
  const itemRes = await createItem(stock, "retry-item");
  const itemId = itemRes.body.id as string;

  function logItem(label: string, body: Record<string, unknown>) {
    console.log(`\n${label}:`);
    console.log(
      JSON.stringify(
        {
          quantity_available: body.quantity_available,
          quantity_held: body.quantity_held,
          quantity_confirmed: body.quantity_confirmed,
        },
        null,
        2,
      ),
    );
  }

  function logReservation(label: string, body: Record<string, unknown>) {
    console.log(`\n${label}:`);
    console.log(
      JSON.stringify(
        {
          id: body.id,
          status: body.status,
        },
        null,
        2,
      ),
    );
  }

  const itemBefore = await getItem(itemId);
  logItem("Item before", itemBefore.body);

  // --- Confirm the same reservation twice ---
  console.log("\n--- Confirming the same reservation twice ---");
  const confirmQty = 3;
  const confirmReservationRes = await createReservation(
    itemId,
    confirmQty,
    uniqueName("confirm-customer"),
  );

  console.log(`Reserved ${confirmQty} units.`);
  const confirmReservationId = confirmReservationRes.body.id as string;

  const firstConfirm = await confirmReservation(confirmReservationId);
  console.log(
    `Confirm #1: ${firstConfirm.status} -> ${firstConfirm.body.status}`,
  );
  logReservation("Reservation before retry", firstConfirm.body);

  const secondConfirm = await confirmReservation(confirmReservationId);
  console.log(
    `Confirm #2 (retry): ${secondConfirm.status} -> ${secondConfirm.body.status}`,
  );
  logReservation("Reservation after retry", secondConfirm.body);

  expect(firstConfirm.status).toBe(201);
  expect(firstConfirm.body.status).toBe("CONFIRMED");
  expect(secondConfirm.status).toBe(200);
  expect(secondConfirm.body.status).toBe("CONFIRMED");

  const itemAfterConfirm = await getItem(itemId);
  logItem("Item after confirming twice", itemAfterConfirm.body);

  expect(itemAfterConfirm.body.quantity_held).toBe(0);
  expect(itemAfterConfirm.body.quantity_confirmed).toBe(confirmQty);
  expect(itemAfterConfirm.body.quantity_available).toBe(stock - confirmQty);

  console.log("\n✅ Single deduction confirmed.");

  // --- Cancel a different reservation twice ---
  console.log("\n--- Cancelling the same reservation twice ---");
  console.log("Creating a new reservation to cancel...");
  const cancelQty = 4;
  const cancelReservationRes = await createReservation(
    itemId,
    cancelQty,
    uniqueName("cancel-customer"),
  );
  console.log(`New reservation created. ${cancelQty} units reserved.`);
  const cancelReservationId = cancelReservationRes.body.id as string;

  const itemBeforeCancel = await getItem(itemId);
  logItem("Item before cancelling twice", itemBeforeCancel.body);

  const firstCancel = await cancelReservation(cancelReservationId);
  console.log(`Cancel #1: ${firstCancel.status} -> ${firstCancel.body.status}`);
  logReservation("Reservation before retry", firstCancel.body);

  const secondCancel = await cancelReservation(cancelReservationId);
  console.log(
    `Cancel #2 (retry): ${secondCancel.status} -> ${secondCancel.body.status}`,
  );
  logReservation("Reservation after retry", secondCancel.body);

  expect(firstCancel.status).toBe(201);
  expect(firstCancel.body.status).toBe("CANCELLED");
  expect(secondCancel.status).toBe(200);
  expect(secondCancel.body.status).toBe("CANCELLED");

  const itemAfterCancel = await getItem(itemId);
  logItem("Item after cancelling twice", itemAfterCancel.body);

  expect(itemAfterCancel.body.quantity_held).toBe(0);
  expect(itemAfterCancel.body.quantity_confirmed).toBe(confirmQty);
  // cancel releases its held units back to available exactly once, so we
  // land back at "stock minus what's confirmed" - if the 2nd cancel had
  // double-released, available would overshoot this by cancelQty.
  expect(itemAfterCancel.body.quantity_available).toBe(stock - confirmQty);

  console.log("\n✅ Single release, no double-release.");

  console.log(`
Summary: 
- Confirm retried twice -> quantity_confirmed=${itemAfterCancel.body.quantity_confirmed} — ✅ Single deduction
- Cancel retried twice -> quantity_available=${itemAfterCancel.body.quantity_available} — ✅ Single release, no double-release
`);
});
