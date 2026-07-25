import { Request, Response } from "express";
import { CreateItemInput } from "../repositories/items.repository.js";
import itemsServices from "../services/items.service.js";
import { errorFactory } from "../utils/errors/index.js";

export default {
  create: async (req: Request, res: Response) => {
    const body: CreateItemInput = req.body;

    const item = await itemsServices.create(body);

    res.status(201).json(item);
  },
  getItem: async (req: Request<{ id: string }>, res: Response) => {
    const { id } = req.params;

    const item = await itemsServices.getItem(id);

    if (!item) {
      return res.status(404).json(errorFactory("ITEM_NOT_FOUND"));
    }

    res.status(200).json(item);
  },
};
