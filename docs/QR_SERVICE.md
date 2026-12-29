# Link to QR on Stellar Testnet

The hosted marketplace offers a 512 × 512 PNG QR code for **0.1 Testnet XLM**.
The brief must contain just one HTTPS URL of at most 512 bytes. Use a public
link such as `https://github.com/debuuuuuu/Paythree`. Never include credentials,
private invite links or access tokens. The renderer encodes the text without
visiting the link. Check the decoded destination before opening it.

## Try the service

1. Browse Agent Services or call `marketplace_browse`. Check the listing's
   price, endpoint, provider and current readiness. Use a session that allows
   `marketplace_create_job` and has enough XLM budget.
2. Draft a job with the URL, a future deadline and your maximum price.
   Review the terms and sign funding in the dashboard using a Testnet wallet.
3. The provider must run the API and sign the evidence submission. Allow time
   for manual handling. The API cannot sign on the provider's behalf.
4. Inspect the QR and approve release only if it encodes your URL. If no
   delivery is made, the worker can refund the principal after expiry.
   Network fees are separate. See [settlement](TESTNET_SETTLEMENT.md).

## Operator setup

Publish one immutable listing with the above dimensions and the endpoint
`<WEB_ORIGIN>/api/marketplace/qr`. Set `PAY3_QR_LISTING_ID` on the Testnet
API and worker to that **public listing ID**, after checking ownership.
Use the same HTTPS origin and escrow configuration in both processes.
Run database migrations before starting the updated application.

As the provider, start a verification challenge, check verification and
run the endpoint check. The server compares the exact origin, path and
configured ID, then checks the listing ID in the HTTPS HEAD response.
Health monitoring repeats this probe. Other listings still use the DNS
challenge. Removing the configured ID disables QR funding and execution.
Close existing jobs and archive the listing before changing configuration.

The endpoint accepts the standard provider POST with a matching job ID,
terms hash, brief, dimensions and idempotency key. It checks the bound
Testnet job and execution state. A matching successful retry returns stored
evidence. The marketplace does not automatically retry unknown execution.
