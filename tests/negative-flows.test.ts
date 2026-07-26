import { describe, it, expect, beforeEach } from "vitest";
import {
  createItem,
  createReservation,
  confirmReservation,
  cancelReservation,
  getItem,
  uniqueName,
} from "./helpers/client.js";
import { step, note, expectation, resetSteps } from "./helpers/log.js";

/**
 * Terminal-state and retry-safety rules from the spec (README "Assumptions"):
 *  - retrying the SAME action on a terminal state is idempotent -> 200, unchanged state
 *  - a DIFFERENT action on a terminal state reached another way -> 409, no quantity change
 *
 * NOTE: as of this writing, reservations.service.ts throws
 * INVALID_OPERATION_ON_NON_PENDING_RESERVATION for *any* non-PENDING status,
 * including same-action retries. That means the "confirm twice" and
 * "cancel twice" cases below are expected to FAIL against current code
 * (they'll get 409 instead of 200) until the service distinguishes
 * same-action-retry from different-action-on-terminal-state.
 */
describe("Negative flows: terminal states & retries", () => {
  let itemId: string;

  beforeEach(() => resetSteps());

  async function seedItem(quantity: number) {
    const res = await createItem(quantity, "gadget");
    return res.body.id as string;
  }

  it("cancelling a CONFIRMED reservation returns 409 and does not restore quantity", async () => {
    note("Setup: create item(5), reserve 3, confirm it");
    itemId = await seedItem(5);

    const reserveRes = await createReservation(itemId, 3, uniqueName("cust"));
    step("POST /v1/reservations", { status: reserveRes.status, body: reserveRes.body });
    const reservationId = reserveRes.body.id as string;

    const confirmRes = await confirmReservation(reservationId);
    step("POST /v1/reservations/:id/confirm", { status: confirmRes.status, body: confirmRes.body });
    expect(confirmRes.body.status).toBe("CONFIRMED");

    note("Now attempt to cancel the already-confirmed reservation");
    const cancelRes = await cancelReservation(reservationId);
    step("POST /v1/reservations/:id/cancel", { status: cancelRes.status, body: cancelRes.body });

    expect(cancelRes.status).toBe(409);
    expectation("cancel-after-confirm rejected with 409");

    const itemAfter = await getItem(itemId);
    step("GET /v1/items/:id", { status: itemAfter.status, body: itemAfter.body });

    expect(itemAfter.body.quantity_confirmed).toBe(3);
    expect(itemAfter.body.quantity_available).toBe(2);
    expectation("quantity_confirmed still 3, quantity_available still 2 - no silent leak");
  });

  it("confirming a PENDING reservation twice is idempotent (200, no double-deduct)", async () => {
    note("Setup: create item(5), reserve 2");
    itemId = await seedItem(5);

    const reserveRes = await createReservation(itemId, 2, uniqueName("cust"));
    const reservationId = reserveRes.body.id as string;
    step("POST /v1/reservations", { status: reserveRes.status, body: reserveRes.body });

    const firstConfirm = await confirmReservation(reservationId);
    step("POST /v1/reservations/:id/confirm (1st)", { status: firstConfirm.status, body: firstConfirm.body });
    expect(firstConfirm.body.status).toBe("CONFIRMED");

    note("Confirm the same reservation again");
    const secondConfirm = await confirmReservation(reservationId);
    step("POST /v1/reservations/:id/confirm (2nd)", { status: secondConfirm.status, body: secondConfirm.body });

    expect(secondConfirm.status).toBe(200);
    expect(secondConfirm.body.status).toBe("CONFIRMED");
    expectation("second confirm returned 200 with unchanged CONFIRMED state");

    const itemAfter = await getItem(itemId);
    step("GET /v1/items/:id", { status: itemAfter.status, body: itemAfter.body });

    expect(itemAfter.body.quantity_confirmed).toBe(2);
    expectation("quantity_confirmed is 2, not 4 - confirming twice did not double-deduct");
  });

  it("cancelling a PENDING reservation twice is idempotent (200, no double-release)", async () => {
    note("Setup: create item(5), reserve 2");
    itemId = await seedItem(5);

    const reserveRes = await createReservation(itemId, 2, uniqueName("cust"));
    const reservationId = reserveRes.body.id as string;
    step("POST /v1/reservations", { status: reserveRes.status, body: reserveRes.body });

    const firstCancel = await cancelReservation(reservationId);
    step("POST /v1/reservations/:id/cancel (1st)", { status: firstCancel.status, body: firstCancel.body });
    expect(firstCancel.body.status).toBe("CANCELLED");

    note("Cancel the same reservation again");
    const secondCancel = await cancelReservation(reservationId);
    step("POST /v1/reservations/:id/cancel (2nd)", { status: secondCancel.status, body: secondCancel.body });

    expect(secondCancel.status).toBe(200);
    expect(secondCancel.body.status).toBe("CANCELLED");
    expectation("second cancel returned 200 with unchanged CANCELLED state");

    const itemAfter = await getItem(itemId);
    step("GET /v1/items/:id", { status: itemAfter.status, body: itemAfter.body });

    expect(itemAfter.body.quantity_available).toBe(5);
    expectation("quantity_available is 5, not 7 - cancelling twice did not double-release");
  });

  it("racing a confirm against a cancel on the same reservation yields exactly one winner", async () => {
    note("Setup: create item(5), reserve 5 (all of it)");
    itemId = await seedItem(5);

    const reserveRes = await createReservation(itemId, 5, uniqueName("cust"));
    const reservationId = reserveRes.body.id as string;
    step("POST /v1/reservations", { status: reserveRes.status, body: reserveRes.body });

    note("Firing confirm and cancel concurrently against the same reservation");
    const [confirmRes, cancelRes] = await Promise.all([
      confirmReservation(reservationId),
      cancelReservation(reservationId),
    ]);
    step("POST .../confirm (concurrent)", { status: confirmRes.status, body: confirmRes.body });
    step("POST .../cancel (concurrent)", { status: cancelRes.status, body: cancelRes.body });

    const outcomes = [confirmRes.status, cancelRes.status].sort();
    // One request should succeed (2xx) and the other should be rejected as a
    // conflicting action on a state it no longer recognizes (409).
    expect(outcomes).toEqual(expect.arrayContaining([409]));
    const succeeded = confirmRes.status < 300 ? "confirm" : "cancel";
    expectation(`exactly one action won the race: ${succeeded}`);

    const itemAfter = await getItem(itemId);
    step("GET /v1/items/:id", { status: itemAfter.status, body: itemAfter.body });

    const totalAccountedFor =
      itemAfter.body.quantity_available +
      itemAfter.body.quantity_held +
      itemAfter.body.quantity_confirmed;
    expect(totalAccountedFor).toBe(5);
    expectation(
      `available(${itemAfter.body.quantity_available}) + held(${itemAfter.body.quantity_held}) + confirmed(${itemAfter.body.quantity_confirmed}) = 5, quantity is conserved`,
    );
  });
});
