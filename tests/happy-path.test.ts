import { describe, it, expect, beforeAll } from "vitest";
import {
  createItem,
  getItem,
  createReservation,
  confirmReservation,
  uniqueName,
} from "./helpers/client.js";
import { step, note, expectation, resetSteps } from "./helpers/log.js";

/**
 * One continuous, linear flow through the whole item -> reservation ->
 * confirmation lifecycle. Every step logs what was sent and what came back
 * so a reviewer can follow the story from the console output alone.
 */
describe("Happy path: create -> reserve -> confirm", () => {
  const customerId = uniqueName("customer");
  let itemId: string;

  beforeAll(() => resetSteps());

  it("creates an item with an initial quantity", async () => {
    note("Creating a new item with 10 units in stock");

    const res = await createItem(10, "widget");
    step("POST /v1/items", { status: res.status, body: res.body });

    expect(res.status).toBe(201);
    expect(res.body.quantity_available ?? res.body.quantity_initial).toBeDefined();
    itemId = res.body.id;

    expectation(`item ${itemId} created`);
  });

  it("shows the freshly created item with full availability", async () => {
    note("Fetching item status right after creation - nothing reserved yet");

    const res = await getItem(itemId);
    step("GET /v1/items/:id", { status: res.status, body: res.body });

    expect(res.status).toBe(200);
    expect(res.body.quantity_total ?? res.body.quantity_initial).toBe(10);
    expect(res.body.quantity_available).toBe(10);
    expect(res.body.quantity_held).toBe(0);
    expect(res.body.quantity_confirmed).toBe(0);

    expectation("quantity_available=10, quantity_held=0, quantity_confirmed=0");
  });

  let reservationId: string;

  it("reserves 4 units for a customer", async () => {
    note(`Customer ${customerId} reserves 4 units`);

    const res = await createReservation(itemId, 4, customerId);
    step("POST /v1/reservations", { status: res.status, body: res.body });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("PENDING");
    expect(res.body.quantity).toBe(4);
    expect(res.body.expires_at).toBeTruthy();
    reservationId = res.body.id;

    expectation(`reservation ${reservationId} created as PENDING`);
  });

  it("shows the reservation held against the item", async () => {
    note("Fetching item status after the reservation - 4 units now held");

    const res = await getItem(itemId);
    step("GET /v1/items/:id", { status: res.status, body: res.body });

    expect(res.status).toBe(200);
    expect(res.body.quantity_available).toBe(6);
    expect(res.body.quantity_held).toBe(4);
    expect(res.body.quantity_confirmed).toBe(0);

    expectation("quantity_available=6, quantity_held=4, quantity_confirmed=0");
  });

  it("confirms the reservation", async () => {
    note(`Confirming reservation ${reservationId}`);

    const res = await confirmReservation(reservationId);
    step("POST /v1/reservations/:id/confirm", { status: res.status, body: res.body });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("CONFIRMED");

    expectation("reservation is now CONFIRMED");
  });

  it("shows the confirmed quantity permanently deducted", async () => {
    note("Fetching item status after confirmation - held moves to confirmed");

    const res = await getItem(itemId);
    step("GET /v1/items/:id", { status: res.status, body: res.body });

    expect(res.status).toBe(200);
    expect(res.body.quantity_available).toBe(6);
    expect(res.body.quantity_held).toBe(0);
    expect(res.body.quantity_confirmed).toBe(4);

    expectation("quantity_available=6, quantity_held=0, quantity_confirmed=4");
  });
});
