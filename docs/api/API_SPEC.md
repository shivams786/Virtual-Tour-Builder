# API Spec

Base paths:

- Legacy: `/api/*`
- Versioned: `/api/v1/*`

Authentication uses JWT bearer tokens. Mutating workspace routes require authentication.

## Auth

### POST `/api/v1/auth/register/`

Creates a user, personal workspace, and JWT pair.

Request:

```json
{"email":"creator@example.com","password":"StrongPass123!","full_name":"Creator One"}
```

Response: `201 Created`

```json
{"user":{"id":1,"email":"creator@example.com","full_name":"Creator One","role":"creator","organizations":[]},"access":"...","refresh":"..."}
```

### POST `/api/v1/auth/login/`

Returns user and JWT pair.

### POST `/api/v1/auth/refresh/`

Returns a new access token and rotated refresh token when configured by SimpleJWT.

### POST `/api/v1/auth/logout/`

Blacklists the refresh token.

### GET `/api/v1/auth/me/`

Returns the current user.

## Tours

### GET `/api/v1/tours/`

Lists public tours for anonymous users. Authenticated users also see owned and workspace tours.

Query parameters:

- `mine=true`
- `status=draft|published`
- `category=...`
- `search=...`
- `ordering=updated_at|published_at|title`

### POST `/api/v1/tours/`

Creates a tour. If `organization` is omitted, the API assigns the user's personal workspace.

### POST `/api/v1/tours/{id}/publish/`

Publishes a tour after at least one scene has a valid panorama.

### POST `/api/v1/tours/{id}/unpublish/`

Returns a tour to draft.

### POST `/api/v1/tours/{id}/reorder_scenes/`

Body:

```json
{"scene_ids":["uuid-1","uuid-2"]}
```

## Scenes

### POST `/api/v1/scenes/`

Creates a scene in a tour the user can edit.

### POST `/api/v1/scenes/{id}/upload_panorama/`

Multipart upload field: `panorama`.

Validation:

- JPEG or WebP only.
- Max size from `PANORAMA_MAX_UPLOAD_MB`.
- Minimum dimensions from settings.
- Approximate 2:1 equirectangular ratio.

## Hotspots

### POST `/api/v1/hotspots/`

Creates a hotspot in a scene the user can edit.

Rules:

- Navigation hotspots require `target_scene`.
- Information hotspots must not include `target_scene`.
- Target scene must belong to the same tour.

## Organizations

### GET `/api/v1/organizations/`

Returns organizations visible to the current user.

### POST `/api/v1/organizations/`

Creates an organization and owner membership.

### GET `/api/v1/organizations/{id}/members/`

Lists organization memberships.

## Operations

### GET `/api/v1/analytics/summary/`

Returns aggregate counts, top categories, member role counts, unread notification count, and recent activity.

### GET `/api/v1/activity/`

Returns activity events visible to the current user.

### GET `/api/v1/audit-logs/`

Returns audit logs for platform admins, organization managers, or the actor's own events.

### GET `/api/v1/notifications/`

Returns the current user's notifications.

### POST `/api/v1/notifications/{id}/mark_read/`

Marks one notification read.

### POST `/api/v1/notifications/mark_all_read/`

Marks all current-user notifications read.
