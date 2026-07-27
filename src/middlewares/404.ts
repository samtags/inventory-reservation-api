import { Request, Response, NextFunction } from "express";
import { errorFactory } from "../utils/errors/index.js";

const notFoundHandler = (req: Request, res: Response, _next: NextFunction) => {
  return res.status(404).json(errorFactory("NOT_FOUND", { path: req.path }));
};

export default notFoundHandler;
