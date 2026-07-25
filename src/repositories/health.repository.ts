import { pool } from "../utils/db/client.js";

export default {
  check: async (): Promise<boolean> => {
    const client = await pool.connect();
    try {
      await client.query("SELECT 1");
      return true;
    } catch (error) {
      return false;
    } finally {
      client.release();
    }
  },
};
