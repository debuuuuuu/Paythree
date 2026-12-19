# Debu — Product and agent experience

## Assigned work

- [ ] Define the first marketplace service, job terms and measurable acceptance criteria.
- [ ] Build provider listings, discovery and job creation in a new marketplace module.
- [ ] Build buyer and provider screens for listings, job status, evidence and settlement.
- [ ] Add marketplace MCP tools for discovery, job creation and status.
- [ ] Implement evidence collection and deterministic checks for the chosen service.
- [ ] Own marketplace database schema changes and migrations. Agree on fields with Manas first.
- [ ] Test onboarding, permissions and the user-facing failure states.

## Ownership

Own the web app, new marketplace modules and marketplace MCP handlers. Coordinate changes to shared API routing, shared types, package manifests and database schema before editing them. Manas owns contract and payment security changes.

## Handoff and Git workflow

- Work on your own branch, such as `codex/devjeet-marketplace`. Never push directly to main.
- Start from the latest main. Commit only your own files and open a small pull request.
- Before merging, fetch main and merge it into your branch. Resolve conflicts with Manas if shared files overlap, then rerun tests.
- Share API contracts and job states with Manas before implementing either side.
- Update this file on your branch. Leave Manas.md to Manas.
