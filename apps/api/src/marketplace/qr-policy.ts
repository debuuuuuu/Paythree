// Railway's shared domain cannot publish per-tenant DNS TXT records. The
// operator must explicitly designate ONE immutable listing in this deployment.
export function isHostedQr(id: string, endpoint: string, env = process.env) {
  return !!id && id === env.PAY3_QR_LISTING_ID && env.PAY3_ESCROW_NETWORK === "testnet" &&
    !!env.WEB_ORIGIN?.startsWith("https://") && endpoint === env.WEB_ORIGIN + "/api/marketplace/qr";
}

export function validQrBrief(brief: string) {
  if (!brief.startsWith("https://") || /[\s\\]/.test(brief) || Buffer.byteLength(brief) > 512) return false;
  try {
    const url = new URL(brief);
    return !!url.hostname && !url.username && !url.password;
  } catch { return false; }
}
