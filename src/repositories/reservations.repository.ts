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
  created_at: Date;
  expires_at: Date;
  confirmed_at?: Date;
  cancelled_at?: Date;
  // not part of the database schema, used to indicate that the operation was a no-op
  _isNoOperation?: boolean;
}

interface ExpiredReservation {
  id: string;
  item_id: string;
  quantity: number;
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
  getById: async (id: string, tx?: PoolClient): Promise<Reservation> => {
    const client = tx ?? (await pool.connect());

    try {
      const query = `
        SELECT id, item_id, customer_id, quantity, status, created_at, expires_at, confirmed_at, cancelled_at
        FROM reservations
        WHERE id = $1
      `;

      const result = await client.query(query, [id]);

      const reservation = result.rows[0];

      return reservation;
    } finally {
      if (!tx) {
        client.release();
      }
    }
  },
  getExpiredReservations: async (
    tx?: PoolClient,
  ): Promise<ExpiredReservation[]> => {
    const client = tx ?? (await pool.connect());

    try {
      const query = `
        SELECT id, quantity, item_id
        FROM reservations
        WHERE NOW() > expires_at AND status = 'PENDING'
      `;

      const result = await client.query<ExpiredReservation>(query);
      return result.rows;
    } finally {
      if (!tx) {
        client.release();
      }
    }
  },
  updateStatus: async (
    id: string,
    status: ReservationStatus,
    tx?: PoolClient,
  ): Promise<Reservation> => {
    const client = tx ?? (await pool.connect());

    try {
      const columns = ["status"];
      const values: Array<string | Date> = [status];

      if (status === "CONFIRMED") {
        columns.push("confirmed_at");
        values.push(new Date());
      }

      if (status === "CANCELLED") {
        columns.push("cancelled_at");
        values.push(new Date());
      }

      let insertColumns = columns.join(", ");
      let insertPlaceholders = columns.map((_, i) => `$${i + 1}`).join(", ");

      const idPlaceholderIndex = values.push(id);

      if (columns.length > 1) {
        insertColumns = `(${insertColumns})`;
        insertPlaceholders = `(${insertPlaceholders})`;
      }

      const query = `
        UPDATE reservations
        SET ${insertColumns} = ${insertPlaceholders}
        WHERE id = $${idPlaceholderIndex} AND status = 'PENDING'
        RETURNING id, item_id, customer_id, quantity, status, created_at, expires_at, confirmed_at, cancelled_at
      `;

      const result = await client.query(query, values);

      const reservation = result.rows[0];

      return reservation;
    } finally {
      if (!tx) {
        client.release();
      }
    }
  },
};
