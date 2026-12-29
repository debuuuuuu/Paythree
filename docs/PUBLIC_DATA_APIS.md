# Public data APIs

Paythree exposes three read-only integrations on the homepage and through the
`public_data_query` MCP tool. They call external services and do not spend
funds, create jobs, or qualify as verified paid marketplace providers.

| Service | Query | Source |
| --- | --- | --- |
| GitHub | Public repository metadata, `owner/repository` | [GitHub REST API](https://docs.github.com/en/rest/repos/repos#get-a-repository) |
| Wikipedia | Article search, up to five results | [MediaWiki search API](https://www.mediawiki.org/wiki/API:Search) |
| USGS | Five most recent magnitude 2.5+ events in the daily feed | [USGS GeoJSON feeds](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php) |

The HTTP endpoint is `POST /marketplace/public-data/query` on the API, or
`POST /api/marketplace/public-data/query` via the website. Example bodies
are `{"service":"github","query":"stellar/stellar-core"}`,
`{"service":"wikipedia","query":"Stellar payment network"}` and
`{"service":"usgs"}`. The MCP tool takes the same arguments. Existing MCP
authentication still applies.

Queries go to the named third parties. Do not send confidential information.
Results are untrusted external data. Upstream availability and limits apply,
including GitHub's unauthenticated rate limit. The API uses fixed HTTPS
destinations, request timeouts, response size limits and a short per-process
cache and request cap. Distributed deployments need shared rate limiting
before high traffic. No third-party credentials are required for these reads.

Run `node --import tsx --test apps/api/test/public-data.test.ts` for offline
validation and projection tests.
