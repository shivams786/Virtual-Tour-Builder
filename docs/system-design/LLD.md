# Low-Level Design

## Backend Apps

- `accounts`: custom email user, JWT login, register, refresh, logout, current user.
- `organizations`: workspace model, membership roles, permission helpers, organization APIs.
- `tours`: tour, scene, hotspot domain models and viewsets.
- `operations`: audit logs, activity events, notifications, analytics summary.
- `common`: request id middleware.

## Permission Model

Organization roles:

- `owner`: manage organization, members, and tours.
- `admin`: manage organization, members, and tours.
- `editor`: create and edit workspace tours.
- `viewer`: read workspace tours, no writes.

Platform admins can access all organizations and operational records.

Tour object access:

- Anonymous users can read published public tours.
- Authenticated owners can read and write their tours.
- Active organization members can read workspace tours.
- Owners, admins, and editors can write workspace tours.

## API Versioning

The API keeps legacy routes under `/api/*` and exposes the same router under `/api/v1/*`.

Current strategy:

- Keep response shapes compatible with the React client.
- Add new resources only under the same route-compatible router.
- Avoid a response envelope until clients can negotiate it.

## Request Tracking

`RequestIDMiddleware` accepts `X-Request-ID` or generates a UUID. Every response includes `X-Request-ID`, and audit logs store it for mutation traceability.

## Mutation Side Effects

Tour, scene, and hotspot mutations call `record_event`, which writes:

- `AuditLog` for compliance and debugging.
- `ActivityEvent` for product feeds.
- Optional `Notification` rows for user-facing alerts.

## Frontend Modules

- `tourService.ts`: tours, scenes, hotspots.
- `platformService.ts`: organizations, analytics, notifications, audit logs.
- `AuthContext.tsx`: session hydration, JWT refresh, current user state.
- `Dashboard.tsx`: creator operations surface.
- `AdminPanel.tsx`: audit and summary console.
