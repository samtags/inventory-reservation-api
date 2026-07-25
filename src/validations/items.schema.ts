import { z } from "zod";

export const createItemSchema = z.object({
  name: z.string().min(1),
  initial_quantity: z.number().int().positive(),
});

export const getItemSchema = z.object({
  id: z.string().uuid(),
});
