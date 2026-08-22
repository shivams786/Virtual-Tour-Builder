# High-Level Design

## Goal

Virtual Tour Builder lets creators and teams build, preview, and publish 360-degree tours made of scenes and hotspots.

## System Context

```mermaid
flowchart LR
  User["Creator or viewer"] --> Web["React web app"]
  Web --> API["Django REST API"]
  API --> DB["PostgreSQL"]
  API --> Media["Local media storage today"]
  API --> Logs["Audit, activity, notifications"]
```

## Main Services

- React client: creator dashboard, tour editor, public tour viewer, operations console.
- Django API: auth, tours, scenes, hotspots, organizations, audit, activity, notifications, analytics.
- PostgreSQL: system of record for identity, workspaces, tours, and operational events.
- Media storage: local filesystem in development; object storage is the production target.

## Core Flows

1. Creator registers or logs in.
2. API ensures the user has a personal organization.
3. Creator creates a tour in a workspace.
4. Creator adds scenes and uploads validated panoramas.
5. Creator adds information or navigation hotspots.
6. Creator publishes the tour after at least one valid panorama scene exists.
7. Public users can view published public tours.
8. Team members can collaborate according to organization role.

## Availability Model

- Public tour browsing should remain available during non-critical operations issues.
- Tour writes require database availability.
- Panorama uploads require API and media storage availability.
- Audit writes are currently synchronous so mutation success and audit consistency stay aligned.

## Trust Boundaries

- Browser to API crosses the public internet boundary.
- API to database is private infrastructure.
- Media uploads are untrusted input and must stay validated.
- Admin console data is scoped by platform admin status or organization membership.
