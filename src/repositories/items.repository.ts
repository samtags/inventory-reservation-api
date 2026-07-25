import { DatabaseError } from "pg";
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
};
