import { z } from "zod";
import { Request, Response } from "express";
import { createReservationSchema } from "../validations/repository.schema.js";
import reservationsService from "../services/reservations.service.js";
import { errorFactory } from "../utils/errors/index.js";

export default {
  create: async (req: Request, res: Response) => {
    const body: z.infer<typeof createReservationSchema> = req.body;

    const reservation = await reservationsService.create(body);

    if (!reservation) {
      return res.status(500).json(errorFactory("INTERNAL_ERROR"));
    }

    res.status(201).json(reservation);
  },
  confirm: async (req: Request<{ id: string }>, res: Response) => {
    const { id } = req.params;

    const reservation = await reservationsService.confirm(id);

    if (!reservation) {
      return res.status(500).json(errorFactory("INTERNAL_ERROR"));
    }

    let statusCode = 201;
    if (reservation._isNoOperation) statusCode = 200;

    res.status(statusCode).json(reservation);
  },
  cancel: async (req: Request<{ id: string }>, res: Response) => {
    const { id } = req.params;

    const reservation = await reservationsService.cancel(id);

    if (!reservation) {
      return res.status(500).json(errorFactory("INTERNAL_ERROR"));
    }

    let statusCode = 201;
    if (reservation._isNoOperation) statusCode = 200;

    res.status(statusCode).json(reservation);
  },
  expire: async (_req: Request, res: Response) => {
    // this endpoint can be a fire and forget endpoint. I returned expired reservation for debugging purpose only.
    const expiredReservations = await reservationsService.expire();
    return res.status(200).json(expiredReservations);
  },
};
