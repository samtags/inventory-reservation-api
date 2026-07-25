import { Router } from "express";
import items from "../controllers/items.controller.js";
import validateRequest from "../middlewares/validateRequest.js";
import validateRequestParams from "../middlewares/validateRequestParams.js";
import {
  createItemSchema,
  getItemSchema,
} from "../validations/items.schema.js";

const router = Router();

router.post("/v1/items", validateRequest(createItemSchema), items.create);

router.get("/v1/items/:id", validateRequestParams(getItemSchema), items.getItem); // prettier-ignore

export default router;
