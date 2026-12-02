# Build context: the repository root (docker compose sets it)
FROM node:26-alpine AS build
ENV PUPPETEER_SKIP_DOWNLOAD=true
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
# --ignore-scripts: Husky's prepare and the Puppeteer and mongod downloads are not needed here
RUN npm ci --ignore-scripts
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN npm run build -w @storeseeker/api

# Production dependencies and compiled code only: no tsx, TypeScript, Vitest or src/
FROM node:26-alpine AS api
ENV NODE_ENV=production PUPPETEER_SKIP_DOWNLOAD=true
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
RUN npm ci --omit=dev --ignore-scripts -w @storeseeker/api && npm cache clean --force
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/api/dist apps/api/dist
WORKDIR /app/apps/api
USER node
EXPOSE 5000
HEALTHCHECK --interval=10s --timeout=5s --start-period=15s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:5000/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "dist/server.js"]

# The worker needs Chrome, which does not run on Alpine
FROM node:26-bookworm-slim AS worker
ENV NODE_ENV=production PUPPETEER_CACHE_DIR=/opt/puppeteer
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
RUN npm ci --omit=dev --ignore-scripts -w @storeseeker/api && npm cache clean --force
# As root: --install-deps installs Chrome's system libraries with apt
RUN apt-get update \
  && cd apps/api && npx puppeteer browsers install chrome --install-deps \
  && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/api/dist apps/api/dist
WORKDIR /app/apps/api
USER node
CMD ["node", "dist/worker.js"]
