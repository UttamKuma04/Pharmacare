# ---------------------------------------------------------------------------
# Stage 1 — build the React frontend
# Only the frontend directory is copied in, so a change to Python code does not
# invalidate the npm layers.
# ---------------------------------------------------------------------------
FROM node:22-slim AS frontend

WORKDIR /frontend

COPY frontend/package.json frontend/package-lock.json* ./
RUN npm ci --no-audit --no-fund

COPY frontend/ ./
RUN npm run build


# ---------------------------------------------------------------------------
# Stage 2 — the Django application
# ---------------------------------------------------------------------------
FROM python:3.10-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DJANGO_SETTINGS_MODULE=mr_doctor.settings

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends libpq5 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# The built SPA; settings.py picks it up via STATICFILES_DIRS and TEMPLATES
# as long as frontend/dist exists before collectstatic runs.
COPY --from=frontend /frontend/dist ./frontend/dist

# Build-time only placeholder so collectstatic can load settings; real
# secrets are injected as environment variables at container runtime.
RUN SECRET_KEY=build-time-placeholder python manage.py collectstatic --noinput

EXPOSE 8000

# Threads, not just processes: chat, prescription and email requests wait on
# slow third parties. Sync workers are killed at --timeout while waiting (or by
# an idle client connection); threaded workers keep serving other requests.
CMD ["gunicorn", "mr_doctor.wsgi:application", "--bind", "0.0.0.0:8000", "--worker-class", "gthread", "--workers", "2", "--threads", "4", "--timeout", "60"]
