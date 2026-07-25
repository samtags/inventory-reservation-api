import { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { errorFactory } from "../utils/errors/index.js";

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    return res
      .status(422)
      .json(errorFactory("VALIDATION_ERROR", err.flatten()));
  }

  if (err instanceof Error && err.message === "QUANTITY_SUM_ERROR") {
    return res.status(500).json(errorFactory("INVALID_QUANTITY_SUM", {}));
  }

  if (err instanceof Error && err.message === "INSUFFICIENT_QUANTITY") {
    return res.status(409).json(errorFactory("INSUFFICIENT_QUANTITY", {}));
  }

  if (err instanceof Error && err.message === "ITEM_QUANTITY_UPDATE_FAILED") {
    return res.status(500).json(errorFactory("ITEM_QUANTITY_UPDATE_FAILED", {}));
  }

  return res.status(500).json(errorFactory("INTERNAL_ERROR", {}));
};

export default errorHandler;
