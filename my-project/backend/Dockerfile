FROM python:3.9-slim AS base

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir --timeout=120 -r requirements.txt

# ── DEV stage: code mounted as volume, hot-reload enabled ──────────────────
FROM base AS dev
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]

# ── TEST stage: code baked in, with test dependencies ──────────────────────
FROM base AS test
COPY . .
RUN pip install --no-cache-dir pytest pytest-cov httpx
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]

# ── PROD stage: code baked into image ──────────────────────────────────────
FROM base AS prod
COPY . .
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
