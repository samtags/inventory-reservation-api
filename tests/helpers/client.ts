import request from "supertest";
import app from "../../src/index.js";

export const client = request(app);

export function uniqueName(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function createItem(quantity: number, namePrefix = "test-item") {
  const res = await client
    .post("/v1/items")
    .send({ name: uniqueName(namePrefix), initial_quantity: quantity });

  return res;
}

export async function getItem(id: string) {
  return client.get(`/v1/items/${id}`);
}

export async function createReservation(
  itemId: string,
  quantity: number,
  customerId: string,
  expiresAt?: Date,
) {
  return client.post("/v1/reservations").send({
    item_id: itemId,
    customer_id: customerId,
    quantity,
    ...(expiresAt ? { expires_at: expiresAt.toISOString() } : {}),
  });
}

export async function confirmReservation(id: string) {
  return client.post(`/v1/reservations/${id}/confirm`);
}

export async function cancelReservation(id: string) {
  return client.post(`/v1/reservations/${id}/cancel`);
}

export async function expireReservations() {
  return client.post("/v1/maintenance/expire-reservations");
}
