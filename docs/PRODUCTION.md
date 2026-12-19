# Release guidance

The local recovery pilot uses simulated settlement. Verify an authorized
Stellar Testnet payment with a compatible provider before considering a
production release.

Review the database migration history and back up the target database before
applying the reviewed migration. Configure the API's recovery signing key,
trusted provider URLs and allowed hosts through the deployment environment.
Keep existing encryption keys and network settings intact.

Deploy the API with its generated Prisma client before the dashboard. Use the
read-only MCP smoke check in [recovery guidance](REBOUND_RECOVERY.md) after
release. Do not use destructive schema pushes on production.

Marketplace escrow and verification are proposed and require separate design,
testing and security review before any real funds are involved.
