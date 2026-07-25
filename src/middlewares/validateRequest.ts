import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";

const validateRequest =
  (schema: ZodSchema) => (req: Request, _res: Response, next: NextFunction) => {
    req.body = schema.parse(req.body); // will throw ZodError if fails, then handled by errorHandler
    next();
  };

export default validateRequest;
