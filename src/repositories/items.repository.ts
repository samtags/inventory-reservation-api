import { DatabaseError, PoolClient } from "pg";
import { pool } from "../utils/db/client.js";

export interface CreateItemInput {
  name: string;
  initial_quantity: number;
}

export interface Item {
  id: string;
  name: string;
  quantity_available: number;
  quantity_initial: number;
  quantity_held: number;
  quantity_confirmed: number;
  created_at: Date;
}

export default {
  create: async (input: CreateItemInput): Promise<Item> => {
    const client = await pool.connect();

    try {
      const query = `
        INSERT INTO items (name, quantity_initial, quantity_available)
        VALUES ($1, $2, $3)
        RETURNING *
      `;

      const result = await client.query<Item>(query, [
        input.name,
        input.initial_quantity,
        input.initial_quantity,
      ]);

      return result.rows[0];
    } catch (error) {
      if (error instanceof DatabaseError) {
        if (error.constraint === "check_quantity_sum") {
          throw new Error("QUANTITY_SUM_ERROR");
        }
      }
      throw error;
    } finally {
      client.release();
    }
  },
  getQuantityAvailable: async (
    id: string,
    tx?: PoolClient,
  ): Promise<number> => {
    const client: PoolClient = tx ?? (await pool.connect());

    try {
      const query = `SELECT quantity_available FROM items WHERE id = $1`;
      const result = await client.query<Pick<Item, "quantity_available">>(
        query,
        [id],
      );

      return result.rows[0].quantity_available;
    } finally {
      if (!tx) {
        client.release();
      }
    }
  },
  getItemById: async (id: string): Promise<Item> => {
    const client = await pool.connect();

    try {
      const query = `SELECT 
        id, 
        name, 
        quantity_initial as quantity_total,
        quantity_available, 
        quantity_held, 
        quantity_confirmed, 
        created_at 
      FROM items WHERE id = $1 `;

      const result = await client.query<Item>(query, [id]);

      return result.rows[0];
    } finally {
      client.release();
    }
  },
  reserveQuantity: async (
    id: string,
    quantity: number,
    tx?: PoolClient,
  ): Promise<boolean> => {
    const client = tx ?? (await pool.connect());

    try {
      const query = `
        UPDATE items
          SET quantity_available = quantity_available - $2,
              quantity_held = quantity_held + $2
          WHERE id = $1 AND quantity_available >= $2
          RETURNING quantity_available, quantity_held
      `;

      const result = await client.query<Item>(query, [id, quantity]);
      return Boolean(result.rowCount);
    } finally {
      if (!tx) {
        client.release();
      }
    }
  },
  confirmQuantity: async (
    id: string,
    quantity: number,
    tx?: PoolClient,
  ): Promise<boolean> => {
    const client = tx ?? (await pool.connect());

    try {
      const query = `
        UPDATE items
          SET quantity_held = quantity_held - $2,
              quantity_confirmed = quantity_confirmed + $2
          WHERE id = $1
          RETURNING quantity_held, quantity_confirmed
      `;

      const result = await client.query<Item>(query, [id, quantity]);
      return Boolean(result.rowCount);
    } finally {
      if (!tx) {
        client.release();
      }
    }
  },
  releaseQuantity: async (
    id: string,
    quantity: number,
    tx?: PoolClient,
  ): Promise<boolean> => {
    const client = tx ?? (await pool.connect());

    try {
      const query = `
        UPDATE items
          SET quantity_held = quantity_held - $2,
              quantity_available = quantity_available + $2
          WHERE id = $1
          RETURNING name, quantity_held, quantity_available
      `;

      const result = await client.query<Item>(query, [id, quantity]);
      const item = result.rows[0];

      if (item)
        console.debug(`(${quantity}) ${item.name} item quantity released`);

      return Boolean(item);
    } finally {
      if (!tx) {
        client.release();
      }
    }
  },
};
