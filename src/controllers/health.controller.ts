import { Request, Response } from "express";

export default {
  check: (_req: Request, res: Response) => {
    res.status(200).json({ message: "OK" });
  },
};
