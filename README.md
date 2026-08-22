# Virtual Tour Builder

Virtual Tour Builder is a full-stack 360-degree tour workspace. Creators can register, work inside organizations, create draft tours, upload validated equirectangular panoramas, capture camera angles, add navigation or information hotspots, choose a map location, publish tours, and let visitors explore them without signing in.

## Stack

- Frontend: Vite, React, TypeScript, Tailwind, shadcn/ui, Pannellum
- Backend: Django, Django REST Framework, Simple JWT
- Database: PostgreSQL for local runtime, SQLite for isolated Django tests
- Media: local Django media storage with JPEG/WebP validation
- Maps: Google Maps JavaScript API through `VITE_GOOGLE_MAPS_API_KEY`
- Platform: organizations, RBAC, audit logs, activity events, notifications, request ids, throttling, and versioned `/api/v1/*` routes

## Engineering Docs

Start with [`docs/README.md`](docs/README.md) for the system design package, including HLD, LLD, database design, API spec, security threat model, capacity planning, failure scenarios, tradeoffs, technical debt, and improvement log.

## Environment

Copy `.env.example` to `.env` for Docker-based development. The Google Maps key is optional; without it, map sections show a setup message and the rest of the app remains usable.

```bash
cp .env.example .env
```

## Run With Docker

```bash
docker compose up --build
```

Open the frontend at `http://localhost:5173` and the API at `http://localhost:8000/api/`.

To add generated demo panoramas and a published sample tour:

```bash
docker compose exec backend python manage.py seed_demo
```

Demo credentials after seeding:

- Email: `creator@example.com`
- Password: `ChangeMe123!`

## Run Without Docker

Backend:

```bash
cd backend
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver 0.0.0.0:8000
```

Frontend:

```bash
npm install
npm run dev
```

## Useful Checks

```bash
cd backend
python manage.py test

cd ..
npm run lint
npm run build
npm test
```

## API Highlights

- `POST /api/v1/auth/register/`
- `POST /api/v1/auth/login/`
- `GET|POST /api/v1/tours/`
- `POST /api/v1/tours/{id}/publish/`
- `POST /api/v1/tours/{id}/reorder_scenes/`
- `GET|POST /api/v1/scenes/`
- `POST /api/v1/scenes/{id}/upload_panorama/`
- `GET|POST /api/v1/hotspots/`
- `GET|POST /api/v1/organizations/`
- `GET /api/v1/analytics/summary/`
- `GET /api/v1/activity/`
- `GET /api/v1/audit-logs/`
- `GET /api/v1/notifications/`
- `GET /api/v1/schema/`

Legacy `/api/*` routes are still available for compatibility. Draft tours are visible to owners and workspace members. Owners, organization admins, and editors can write. Published public tours can be opened by anonymous visitors. The backend ignores client-supplied owner IDs and rejects hotspots that link across tours.

## Panorama Upload Rules

Uploads must be readable JPEG or WebP images, under `PANORAMA_MAX_UPLOAD_MB`, at least `PANORAMA_MIN_WIDTH` by `PANORAMA_MIN_HEIGHT`, and close to a 2:1 equirectangular aspect ratio. The seed command generates safe local demo panoramas instead of committing third-party media.
