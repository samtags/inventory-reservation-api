import { Request, Response } from "express";
import healthService from "../services/health.service.js";

export default {
  check: (_req: Request, res: Response) => {
    res.status(200).json({ message: "OK" });
  },
  db: async (_req: Request, res: Response) => {
    const isConnected = await healthService.check();

    if (!isConnected) {
      return res.status(500).json({ message: "Database connection failed" });
    }

    res.status(200).json({ message: "OK" });
  },
};
