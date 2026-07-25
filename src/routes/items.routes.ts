import { Router } from "express";
import items from "../controllers/items.controller.js";
import validateRequest from "../middlewares/validateRequest.js";
import { createItemSchema } from "../validations/items.schema.js";

const router = Router();

router.post("/v1/items", validateRequest(createItemSchema), items.create);

router.get("/v1/items/:id", () => {});

export default router;
