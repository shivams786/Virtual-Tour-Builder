# Security Threat Model

## Assets

- User accounts and JWTs.
- Private draft tours.
- Uploaded panorama media.
- Organization membership and role assignments.
- Audit logs and request metadata.

## Actors

- Anonymous viewer.
- Authenticated creator.
- Organization member.
- Platform admin.
- Malicious uploader.
- Compromised browser session.

## Threats And Controls

| Threat | Control |
| --- | --- |
| Unauthorized draft access | Querysets only expose public tours, owned tours, or visible workspace tours. |
| Unauthorized writes | Object permissions use `user_can_edit_tour` and organization roles. |
| Cross-tour hotspot links | Serializer validation rejects target scenes from other tours. |
| Malicious file upload | Panorama validation checks type, readability, size, dimensions, and aspect ratio. |
| Token theft | Short access token lifetime, refresh rotation, refresh blacklist on logout. |
| Brute-force API use | DRF anonymous and user throttles. |
| Missing traceability | Request ids are returned and stored in audit logs. |
| Over-broad admin data | Audit/activity querysets are scoped by platform admin, organization manager, or actor. |

## Current Residual Risk

- Uploaded files are validated but not virus-scanned.
- Local media storage does not provide signed URLs or CDN isolation.
- Invitation flows are not yet email-token based.
- Audit logs are mutable by database admins; append-only storage is future work.

## Recommended Next Controls

- Add object storage with private buckets and signed URLs.
- Add background malware scanning for uploaded files.
- Add MFA support for platform admins.
- Export audit logs to append-only storage.
- Add security headers and deployment TLS checks at the reverse proxy layer.
