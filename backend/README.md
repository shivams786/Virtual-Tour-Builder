# Backend

The Django backend provides JWT authentication, PostgreSQL-backed tours, scene uploads, hotspot editing, publishing controls, and public discovery endpoints.

## Local commands

```bash
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver 0.0.0.0:8000
```

Use PostgreSQL for the normal development runtime. Django tests use SQLite automatically so the permission and validation suite can run without a local database service.
