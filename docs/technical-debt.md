# Technical Debt

| Area | Debt | Risk | Proposed Fix |
| --- | --- | --- | --- |
| Media | Local filesystem storage | Production upload and delivery limits | Move to S3-compatible object storage |
| Media | No async processing | Slow uploads and no thumbnails | Add worker queue and processing states |
| Security | No malware scanning | Unsafe user-generated files | Add scanner and quarantine |
| Collaboration | No email invitation acceptance | Admin must add existing users | Add invite token model and email delivery |
| API | Shared legacy/v1 serializers | Harder breaking-change isolation | Add version-specific serializers when needed |
| Audit | Synchronous DB-only records | Latency and retention growth | Add outbox and archival policy |
| Frontend | Dashboard uses direct fetch lifecycle | More boilerplate as app grows | Move platform data to React Query hooks |
| Testing | No browser E2E suite | UI regressions can slip | Add Playwright smoke flows |
