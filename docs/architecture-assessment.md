# Current Architecture Assessment

## What Exists

Virtual Tour Builder is a full-stack product with a Django REST API and a Vite/React client. The current implementation supports JWT authentication, creator-owned tours, scene uploads, panorama validation, hotspot linking, publishing controls, public discovery, Docker-oriented local setup, and automated backend/frontend tests.

Recent foundation work adds organization workspaces, memberships with RBAC, versioned `/api/v1/*` routes, audit logs, activity events, notifications, request ids, throttling, and analytics summary endpoints.

## Strengths

- Real server-side permissions protect private drafts and write operations.
- Media upload validation checks file type, size, dimensions, and equirectangular aspect ratio.
- Core domain models are normalized around tours, scenes, and hotspots.
- API and frontend are typed enough to evolve without rewriting the product shell.
- Tests cover authentication, ownership, workspace editing, viewer denial, publishing, hotspots, and invalid panoramas.

## Key Gaps

- No background worker yet for image processing, thumbnails, virus scanning, or async notification delivery.
- Audit/activity tracking is database-backed but not exported to external observability systems.
- RBAC supports existing users; full invitation emails and acceptance flows are still future work.
- Object storage/CDN integration is documented as a production path but local media remains the default.
- API versioning is route-level compatibility, not a full response-envelope migration.

## Highest-Value Next Step

Add async media processing and object storage. That would improve reliability for the largest operational risk: user-generated panorama files.
