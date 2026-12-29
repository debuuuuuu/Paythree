import { Router } from "express";
import { PublicDataError, queryPublicData } from "./public-data.js";

export const publicDataRouter = Router();
publicDataRouter.post("/public-data/query", async (req, res) => {
  try {
    res.set("Cache-Control", "no-store").json(await queryPublicData(req.body));
  } catch (error) {
    if (error instanceof PublicDataError) {
      res.status(error.status).json({ error: error.message });
      return;
    }
    throw error;
  }
});
