import { Router } from "express";
import QRCode from "qrcode";
import * as z from "zod/v4";
import { prisma } from "@pay3/database";
import { isHostedQr, validQrBrief } from "./qr-policy.js";

const qrRequest = z.object({
  jobId: z.string().min(1).max(100),
  termsHash: z.string().regex(/^[0-9a-f]{64}$/),
  width: z.literal(512), height: z.literal(512),
  brief: z.string().refine(validQrBrief),
}).strict();

export async function renderQr(brief: string) {
  if (!validQrBrief(brief)) throw new Error("Expected a public HTTPS URL");
  // Encode only. Never visit the supplied URL or fetch third-party assets.
  return QRCode.toBuffer(brief, { width: 512, margin: 4, errorCorrectionLevel: "M" });
}

export const qrRouter = Router();
qrRouter.head("/qr", (_req, res) => {
  const id = process.env.PAY3_QR_LISTING_ID;
  if (!id || !process.env.PAY3_ESCROW_CONTRACT_ID || process.env.PAY3_ESCROW_NETWORK !== "testnet") return res.sendStatus(404);
  res.set("Cache-Control", "no-store").set("X-Paythree-Listing", id).sendStatus(200);
});

qrRouter.post("/qr", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const id = process.env.PAY3_QR_LISTING_ID;
  if (!id || !process.env.PAY3_ESCROW_CONTRACT_ID || process.env.PAY3_ESCROW_NETWORK !== "testnet") return res.sendStatus(404);
  const input = qrRequest.safeParse(req.body);
  if (!input.success || input.data.jobId !== req.get("Idempotency-Key"))
    return res.status(400).json({ error: "Invalid QR job or missing idempotency key" });

  const { jobId, termsHash, brief, width, height } = input.data;
  const job = await prisma.marketplaceJob.findFirst({
    where: { id: jobId, listingId: id, brief, width, height,
      settlement: { is: { termsHash, network: "testnet", contractId: process.env.PAY3_ESCROW_CONTRACT_ID } } },
    select: { endpointUrl: true, status: true, deadline: true,
      settlement: { select: { executionState: true, evidencePng: true } } },
  });
  if (!job?.settlement || !isHostedQr(id, job.endpointUrl)) return res.sendStatus(404);
  const { executionState, evidencePng } = job.settlement;
  if (executionState === "SUCCEEDED" && evidencePng)
    return res.type("png").send(Buffer.from(evidencePng));
  if (job.status !== "FUNDED" || job.deadline <= new Date() || executionState !== "RUNNING")
    return res.sendStatus(409);
  res.type("png").send(await renderQr(brief));
});
