import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";

const validateRequestParams =
  (schema: ZodSchema) => (req: Request, _res: Response, next: NextFunction) => {
    const params = schema.parse(req.params);
    req.params = params as never;

    next();
  };

export default validateRequestParams;
