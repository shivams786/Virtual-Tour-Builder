# Tradeoffs

## Synchronous Audit Writes

Decision: write audit logs in the request path.

Pros:

- Mutations and audit records stay consistent.
- Easier to test and reason about.

Cons:

- Adds write latency.
- Audit database errors can fail user mutations.

Future path: transactional outbox with async export.

## Route-Level API Versioning

Decision: add `/api/v1/*` while preserving `/api/*`.

Pros:

- No frontend rewrite required.
- Clean path for future clients.

Cons:

- Legacy and v1 currently share serializers and response shapes.
- Breaking changes still need version-specific serializers later.

## Nullable Tour Organization

Decision: add `organization` as nullable for backward compatibility.

Pros:

- Existing data migrates safely.
- Owner-only tours still work.

Cons:

- Permission logic must handle tours without organizations.

Future path: backfill all tours and make organization non-null.

## Local Media Default

Decision: keep local media for development.

Pros:

- Simple local setup.
- Tests remain fast.

Cons:

- Not sufficient for production scale or isolation.

Future path: object storage and CDN.
