# ── Етап 1: збірка ────────────────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

# ── Етап 2: фінальний образ ──────────────────────────────────────────────
FROM node:20-alpine
WORKDIR /app

# Безпека: запуск від non-root користувача
RUN addgroup -S devcourses && adduser -S devcourses -G devcourses

COPY --from=builder /app/node_modules ./node_modules
COPY --chown=devcourses:devcourses . .

USER devcourses
EXPOSE 3005

ENV NODE_ENV=production
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3005/ || exit 1

CMD ["node", "server.js"]
