import { z } from "zod";

export const createReservationSchema = z.object({
  item_id: z.string().uuid(),
  quantity: z.number().int().positive(),
  customer_id: z.string(),
  expires_at: z.date().optional(),
});

export const confirmReservationParamsSchema = z.object({
  id: z.string().uuid(),
});

export const cancelReservationParamsSchema = z.object({
  id: z.string().uuid(),
});
