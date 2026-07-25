import { Request, Response } from "express";
import { CreateItemInput } from "../services/items.service.js";
import itemsServices from "../services/items.service.js";

export default {
  create: async (req: Request, res: Response) => {
    const body: CreateItemInput = req.body;

    const item = await itemsServices.create(body);

    res.status(201).json(item);
  },
};
