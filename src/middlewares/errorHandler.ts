import { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { errorFactory } from "../utils/errors/index.js";

const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (err instanceof ZodError) {
    return res
      .status(422)
      .json(errorFactory("VALIDATION_ERROR", err.flatten()));
  }

  return res.status(500).json(errorFactory("INTERNAL_ERROR", err));
};

export default errorHandler;
