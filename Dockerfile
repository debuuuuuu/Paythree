FROM node:22-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates postgresql-15 \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
FROM base AS build
COPY . .
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_MCP_URL
ENV NEXT_TELEMETRY_DISABLED=1 API_PROXY_ORIGIN=http://127.0.0.1:4000
RUN npm ci --no-audit --no-fund && npm run db:generate && npm run build:api && npm run build
FROM base AS runner
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 API_PROXY_ORIGIN=http://127.0.0.1:4000
COPY --from=build /app /app
EXPOSE 3000
CMD ["sh", "scripts/start-railway-testnet.sh"]
