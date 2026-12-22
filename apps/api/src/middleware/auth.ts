import type { NextFunction, Request, Response } from "express";
import { recoveryOwner } from "../recovery-owner.js";
import { findUserById } from "../auth-store.js";

export type AuthedRequest = Request & {
  userId: string;
  walletPublicKey: string;
};

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const userId = recoveryOwner(req);
  if (!userId) {
    res.status(401).json({ error: "not authenticated" });
    return;
  }

  const user = await findUserById(userId);
  if (!user) {
    res.status(401).json({ error: "not authenticated" });
    return;
  }

  (req as AuthedRequest).userId = user.id;
  (req as AuthedRequest).walletPublicKey = user.publicKey;
  next();
}
