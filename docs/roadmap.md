# Implementation Roadmap

## Phase 1: Production Foundation

Status: implemented.

- Add `/api/v1/*` route namespace while preserving legacy `/api/*`.
- Add organizations, memberships, and workspace-aware RBAC.
- Add audit logs, activity events, notifications, analytics summary, request ids, and throttles.
- Extend frontend dashboard and admin console to surface workspace and operations data.
- Add system design, API, security, operations, and debt docs.

## Phase 2: Media Reliability

Status: next.

- Move panorama storage to S3-compatible object storage.
- Generate thumbnails and tiles asynchronously.
- Add image scanning and quarantine status.
- Add upload sessions for large files.
- Add retryable background jobs and dead-letter handling.

## Phase 3: Collaboration Product

Status: planned.

- Add invitation tokens and email acceptance.
- Add role-change audit alerts.
- Add comments, review status, and publish approval workflows.
- Add organization settings for branding and map defaults.

## Phase 4: Scale And Observability

Status: planned.

- Add metrics export, traces, and structured audit sinks.
- Add CDN, cache headers, and public tour edge caching.
- Add read replicas for discovery-heavy traffic.
- Add load testing and SLO dashboards.
