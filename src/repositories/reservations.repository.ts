import { pool } from "../utils/db/client.js";
import { PoolClient } from "pg";

export interface CreateReservationInput {
  item_id: string;
  quantity: number;
  customer_id: string;
  expires_at?: Date;
}

export type ReservationStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CANCELLED"
  | "EXPIRED";

export interface Reservation {
  id: string;
  item_id: string;
  customer_id: string;
  quantity: number;
  status: ReservationStatus;
  expires_at: Date;
}

export default {
  create: async (
    input: CreateReservationInput,
    tx?: PoolClient,
  ): Promise<Reservation> => {
    const client = tx ?? (await pool.connect());

    try {
      // create reservation
      const columns = ["item_id", "customer_id", "quantity"];
      const values: Array<string | number | Date> = [input.item_id, input.customer_id, input.quantity]; // prettier-ignore

      if (input.expires_at) {
        columns.push("expires_at");
        values.push(input.expires_at);
      }

      const insertColumns = columns.join(",");
      const insertPlaceholders = columns.map((_, i) => `$${i + 1}`).join(",");

      const createReservationQuery = `
        INSERT INTO reservations (${insertColumns})
        VALUES (${insertPlaceholders})
        RETURNING id, item_id, customer_id, quantity, status, expires_at
      `;

      const createReservationResult = await client.query(
        createReservationQuery,
        values,
      );

      const reservation = createReservationResult.rows[0];

      return reservation;
    } finally {
      if (!tx) {
        client.release();
      }
    }
  },
};
