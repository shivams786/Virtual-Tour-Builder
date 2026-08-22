# Database Design

## Entity Overview

```mermaid
erDiagram
  User ||--o{ Tour : owns
  User ||--o{ Organization : owns
  User ||--o{ OrganizationMember : joins
  Organization ||--o{ OrganizationMember : has
  Organization ||--o{ Tour : contains
  Tour ||--o{ Scene : contains
  Scene ||--o{ Hotspot : contains
  Scene ||--o{ Hotspot : target
  Tour ||--o{ AuditLog : records
  Tour ||--o{ ActivityEvent : records
  Organization ||--o{ Notification : scopes
  User ||--o{ Notification : receives
```

## Tables

### accounts_user

Custom Django user keyed by email. Stores `full_name` and platform role (`creator`, `admin`).

### organizations_organization

Workspace record with UUID primary key, unique slug, owner, plan, status, billing email, timestamps.

### organizations_organizationmember

Membership record connecting users to organizations. Unique on `(organization, user)`. Stores role and status.

### tours_tour

Tour record with UUID primary key, owner, optional organization, publication status, visibility, location, cover image, and timestamps.

### tours_scene

Scene record with UUID primary key, parent tour, panorama image, display order, initial camera values, optional location, and timestamps.

### tours_hotspot

Hotspot record with UUID primary key, parent scene, kind, yaw/pitch coordinates, optional target scene, body text, and sort order.

### operations_auditlog

Immutable operational record for mutations. Stores actor, organization, tour, action, target type/id, metadata, IP, user agent, request id, and creation time.

### operations_activityevent

Product activity feed row scoped by actor, organization, and tour.

### operations_notification

User notification row with kind, title, body, metadata, read state, and timestamps.

## Indexing Strategy

- Tour discovery: `(status, visibility)`, `(category)`, `(slug)`.
- Creator dashboard: `(owner, -updated_at)`.
- Workspace dashboard: `(organization, status, -updated_at)`.
- Scene ordering: `(tour, order)`.
- Hotspot rendering: `(scene, sort_order)`.
- Audit lookup: `(organization, -created_at)`, `(actor, -created_at)`, `(request_id)`.
- Notifications: `(user, is_read, -created_at)`.

## Data Retention

Audit logs should be retained for at least 180 days in production. Long-term retention can move old records to cheaper storage while preserving request id and target metadata.
