import { describe, it, expect, beforeEach } from "vitest";
import {
  client,
  createItem,
  createReservation,
  getItem,
  uniqueName,
} from "./helpers/client.js";
import { backdateReservationExpiry, testPool } from "./helpers/db.js";
import { step, note, expectation, resetSteps } from "./helpers/log.js";

/**
 * item creation -> multiple reservations with a short custom expiration ->
 * wait -> run the expire endpoint -> before/after of the item.
 *
 * NOTE: createReservationSchema currently validates expires_at with
 * z.date(), which rejects the ISO string every real JSON request body
 * sends - there is no way to pass a custom expiry through the HTTP API
 * today. To keep this test fast (instead of waiting out the real 3-minute
 * default from the migration), we create reservations normally through the
 * API and then backdate expires_at directly in Postgres. That's a test-only
 * workaround, not a statement that the API supports custom expiry.
 */
describe("Expiration: releases stale holds back to availability", () => {
  beforeEach(() => resetSteps());

  it("expires PENDING reservations past their expiry and releases their quantity", async () => {
    const stock = 10;

    note(`Creating item with ${stock} units`);
    const itemRes = await createItem(stock, "perishable-item");
    step("POST /v1/items", { status: itemRes.status, body: itemRes.body });
    const itemId = itemRes.body.id as string;

    note("Creating 2 reservations (3 units, 2 units) that will be made to expire in 5s");
    const reservationA = await createReservation(itemId, 3, uniqueName("cust-a"));
    const reservationB = await createReservation(itemId, 2, uniqueName("cust-b"));
    step("Reservation A", { status: reservationA.status, body: reservationA.body });
    step("Reservation B", { status: reservationB.status, body: reservationB.body });

    const fiveSecondsFromNow = new Date(Date.now() + 5_000);
    await backdateReservationExpiry(reservationA.body.id, fiveSecondsFromNow);
    await backdateReservationExpiry(reservationB.body.id, fiveSecondsFromNow);
    note(`Backdated both reservations to expire at ${fiveSecondsFromNow.toISOString()}`);

    const itemBefore = await getItem(itemId);
    step("GET /v1/items/:id (before expiry)", { status: itemBefore.status, body: itemBefore.body });
    expect(itemBefore.body.quantity_available).toBe(5); // 10 - 3 - 2
    expect(itemBefore.body.quantity_held).toBe(5);
    expectation("before expiry: quantity_available=5, quantity_held=5");

    note("Waiting 6 seconds for the reservations to pass their expiry window...");
    await new Promise((resolve) => setTimeout(resolve, 6_000));

    note("Calling the maintenance endpoint to expire stale reservations");
    const preExpireStatuses = await testPool.query(
      "SELECT status FROM reservations WHERE id = ANY($1)",
      [[reservationA.body.id, reservationB.body.id]],
    );
    step("Reservation statuses just before calling expire endpoint", preExpireStatuses.rows);

    const maintenanceRes = await client.post("/v1/maintenance/expire-reservations");
    step("POST /v1/maintenance/expire-reservations", {
      status: maintenanceRes.status,
      body: maintenanceRes.body,
    });
    expect(maintenanceRes.status).toBe(200);

    const itemAfter = await getItem(itemId);
    step("GET /v1/items/:id (after expiry)", { status: itemAfter.status, body: itemAfter.body });

    expect(itemAfter.body.quantity_available).toBe(10);
    expect(itemAfter.body.quantity_held).toBe(0);
    expectation("after expiry: quantity_available=10, quantity_held=0 - fully released");

    const finalStatuses = await testPool.query(
      "SELECT id, status FROM reservations WHERE id = ANY($1)",
      [[reservationA.body.id, reservationB.body.id]],
    );
    step("Final reservation statuses", finalStatuses.rows);
    finalStatuses.rows.forEach((row: { status: string }) => {
      expect(row.status).toBe("EXPIRED");
    });
    expectation("both reservations now have status=EXPIRED");
  });

  it("does not touch reservations that have not expired yet", async () => {
    const stock = 5;

    note(`Creating item with ${stock} units and one reservation that expires far in the future`);
    const itemRes = await createItem(stock, "not-yet-item");
    const itemId = itemRes.body.id as string;
    step("POST /v1/items", { status: itemRes.status, body: itemRes.body });

    const reservation = await createReservation(itemId, 2, uniqueName("cust-c"));
    step("POST /v1/reservations", { status: reservation.status, body: reservation.body });

    note("Calling expire endpoint immediately - this reservation is nowhere near its 3-minute default expiry");
    const expireRes = await client.post("/v1/maintenance/expire-reservations");
    step("POST /v1/maintenance/expire-reservations", { status: expireRes.status, body: expireRes.body });

    const itemAfter = await getItem(itemId);
    step("GET /v1/items/:id", { status: itemAfter.status, body: itemAfter.body });

    expect(itemAfter.body.quantity_held).toBe(2);
    expect(itemAfter.body.quantity_available).toBe(3);
    expectation("untouched: quantity_held=2, quantity_available=3 - still PENDING, not prematurely expired");
  });
});
