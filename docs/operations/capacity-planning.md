# Capacity Planning

## Current Assumptions

- Small team and portfolio-grade usage.
- PostgreSQL is the primary bottleneck for metadata.
- Media storage and upload bandwidth become the first scaling concern.
- Public tour reads can outnumber creator writes by two orders of magnitude.

## Baseline Targets

| Area | Target |
| --- | --- |
| Creator dashboard | p95 under 500 ms for metadata reads |
| Public tour detail | p95 under 300 ms excluding media transfer |
| Panorama upload | Accept 24 MB files by default |
| API availability | 99.5 percent for a single-region deployment |
| Audit write | Same transaction window as the user mutation |

## Scaling Plan

1. Add object storage for panoramas and cover images.
2. Put public media behind a CDN.
3. Add Redis for throttling, caching, and future background job coordination.
4. Add Celery or RQ workers for thumbnails, tiles, scanning, and notifications.
5. Add read replicas for public discovery if metadata reads become hot.

## Capacity Signals

- Database CPU over 70 percent for sustained windows.
- Upload failure rate above 1 percent.
- Public tour detail p95 above 500 ms.
- Audit table growth above retention budget.
- Media storage egress cost crossing monthly threshold.
