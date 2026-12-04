FROM node:22-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM dependencies AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN --mount=type=cache,id=ecume-next-build,target=/app/.next/cache,sharing=locked npm run build && npm run build:worker && npm run build:access-worker

FROM node:22-alpine AS worker-dependencies
WORKDIR /app
COPY docker/workers/package.json docker/workers/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

FROM node:22-alpine AS web
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]

FROM node:22-alpine AS worker
WORKDIR /app
ENV NODE_ENV=production
COPY --from=worker-dependencies --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist/push-worker.mjs ./worker.mjs
USER node
HEALTHCHECK --interval=60s --timeout=5s --start-period=90s --retries=3 CMD node -e "try{const s=require('node:fs').statSync('/tmp/ecume-push-heartbeat');process.exit(Date.now()-s.mtimeMs<180000?0:1)}catch{process.exit(1)}"
CMD ["node", "worker.mjs"]

FROM node:22-alpine AS access-worker
WORKDIR /app
ENV NODE_ENV=production
COPY --from=worker-dependencies --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist/access-worker.mjs ./access-worker.mjs
USER node
HEALTHCHECK --interval=60s --timeout=5s --start-period=90s --retries=3 CMD node -e "try{const s=require('node:fs').statSync('/tmp/ecume-access-heartbeat');process.exit(Date.now()-s.mtimeMs<180000?0:1)}catch{process.exit(1)}"
CMD ["node", "access-worker.mjs"]
