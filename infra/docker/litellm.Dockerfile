# ── Stage 1: Build ───────────────────────────────────────
FROM python:3.11-slim AS builder

RUN pip install --no-cache-dir litellm[proxy]

# ── Stage 2: Runtime ─────────────────────────────────────
FROM python:3.11-slim

COPY --from=builder /usr/local/lib/python3.11/site-packages /usr/local/lib/python3.11/site-packages
COPY --from=builder /usr/local/bin/litellm /usr/local/bin/litellm

WORKDIR /app
COPY litellm_config.yaml /app/litellm_config.yaml

EXPOSE 4000

ENTRYPOINT ["litellm", "--config", "/app/litellm_config.yaml", "--host", "0.0.0.0", "--port", "4000"]
