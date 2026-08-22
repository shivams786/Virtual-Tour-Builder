# Failure Scenarios

## Database Unavailable

Impact: authentication, dashboards, publishing, and tour edits fail.

Current behavior: API returns server errors from Django.

Mitigation:

- Add health checks and fail-fast readiness probes.
- Use managed PostgreSQL with automated backups.
- Add runbook for restore and migration rollback.

## Media Storage Unavailable

Impact: panorama upload and media retrieval fail.

Current behavior: local filesystem access is required.

Mitigation:

- Move media to object storage.
- Add retries for transient upload failures.
- Add status fields for pending/failed processing.

## Invalid Or Malicious Upload

Impact: upload request rejected; no scene publication unless a valid panorama exists.

Current control: validation checks readability, format, dimensions, size, and ratio.

Future mitigation:

- Add virus scanning.
- Add quarantine state.
- Strip metadata before publishing derivatives.

## Audit Write Failure

Impact: current synchronous mutations fail if audit insert fails.

Reason: consistency is preferred over silent unaudited writes for sensitive operations.

Future mitigation:

- Use transactional outbox for durable async export.
- Alert on outbox lag.

## Token Refresh Failure

Impact: frontend clears local tokens and emits auth-lost event.

Mitigation:

- Keep refresh token lifetime reasonable.
- Consider device/session management for revocation.
