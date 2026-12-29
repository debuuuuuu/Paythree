# Marketplace catalog

The first marketplace increment stores provider-declared banner PNG API listings.
It supports public discovery and opt-in publishing and archiving through MCP.
Listings record a price in XLM, endpoint, description and requested dimensions.
They do not establish provider identity, verify output, invoke the endpoint,
authorize spending or move funds.

## Interfaces

- `GET /marketplace/listings` returns up to 100 most recent active listings.
- `POST /marketplace/listings` requires an active MCP bearer session with the
  explicit `marketplace_publish` permission.
- `POST /marketplace/listings/:id/archive` requires the same permission and
  ownership of the listing.
- Hosted and stdio MCP expose `marketplace_browse`, `marketplace_publish` and
  `marketplace_archive`.

Enable marketplace publishing when creating a session in the dashboard.
Publishing requires title, description, endpointUrl, priceXlm, width, height and
idempotencyKey. Reuse the same key and fields to retry a publication. A changed
request with the same key returns a conflict. An archived listing stays archived
on retry; use a new key for a new listing.

Example MCP arguments

```json
{
  "title": "Campaign banners",
  "description": "PNG campaign banners",
  "endpointUrl": "https://design.example.com/banner",
  "priceXlm": "1.25",
  "width": 1200,
  "height": 628,
  "idempotencyKey": "banner_1"
}
```

Publication stores metadata. The worker later probes the endpoint, and
the settlement service calls it after funding when the provider requests
execution. See [Testnet settlement](TESTNET_SETTLEMENT.md) for the payload,
permissions and PNG checks.

## Development

Generate Prisma after changing the schema. Apply the migration only to an
appropriate local test database first. Existing installations must review and
apply the migration through their normal deployment process.

```bash
npm run db:generate
node --import tsx --test apps/api/test/marketplace-catalog.test.ts
```

A PostgreSQL integration test is also available. Use a disposable local
database named `paythree_catalog_test` with the current schema applied.
Set `DATABASE_URL`, `DIRECT_URL` and `PAY3_TEST_MARKETPLACE_DATABASE_URL` to
that same local database URL, then run

```bash
node --import tsx --test apps/api/test/marketplace-postgres.test.ts apps/api/test/marketplace-provider-postgres.test.ts apps/api/test/qr-postgres.test.ts
```

The test creates and removes its own test users. It exercises concurrent
publication, idempotency conflicts, ownership, revocation and hosted MCP.
It skips when the test URL is not set.

The dashboard is at `/dashboard/marketplace`. Use a configured API and
PostgreSQL database for persistent listings. The integration test does not establish production deployment readiness.

## Website provider workspace

Use **Publish a service** in Agent Services to sign in with a wallet and open
the provider workspace. The signed owner cookie requires a configured
`PAY3_RECOVERY_SESSION_KEY` of at least 32 characters. Configure `WEB_ORIGIN`
to the exact website origin. Cookie-authenticated mutations require that origin.

Providers can publish and archive their own listings. For domain ownership,
add the displayed DNS TXT record and check it before the 24-hour challenge
expires. After ownership verification, the provider can request a restricted
HTTPS HEAD check. The check accepts a successful response from a public IPv4
address, verifies TLS, pins the checked address and does not follow redirects.
Checks are rate-limited per listing. Services that do not support HEAD may
remain unchecked.

The [first-party QR service](QR_SERVICE.md) has a separate HTTPS proof
for one operator-designated Testnet listing. It cannot verify third-party
listings. The catalog reports `verificationMethod` as `dns`, `hosted_https`
or null. The worker rechecks the proof and endpoint. Funding needs a healthy
check within 30 minutes.

Endpoint control and reachability cannot certify delivery quality or payment
safety. Production deployments also need network-level egress restrictions,
abuse controls and catalog pagination.
