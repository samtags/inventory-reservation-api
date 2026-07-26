import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

export const testPool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

/**
 * The API's createReservationSchema uses z.date(), which rejects the ISO
 * string every JSON body actually sends - there is currently no way to pass
 * a custom expires_at through the HTTP API. This backdates it directly in
 * Postgres after creation so expiration tests don't have to wait out the
 * real 3-minute default.
 */
export async function backdateReservationExpiry(
  reservationId: string,
  expiresAt: Date,
) {
  await testPool.query("UPDATE reservations SET expires_at = $1 WHERE id = $2", [
    expiresAt,
    reservationId,
  ]);
}
