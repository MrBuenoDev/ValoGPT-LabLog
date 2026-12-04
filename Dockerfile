# ---- Dependencies ----
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci \
 # pdf-parse -> pdfjs-dist needs canvas shims (DOMMatrix/ImageData/Path2D) at runtime,
 # which are not guaranteed to be present in a pruned standalone bundle
 && npm install --no-save @napi-rs/canvas

# ---- Build ----
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# ILMU_* values are injected at runtime; a dummy key keeps next build from failing.
# Passed as build args so they are not persisted in the final image config.
ARG ILMU_BASE_URL=https://api.ilmu.ai/v1
ARG ILMU_API_KEY=dummy-build-key
ARG ILMU_MODEL=ilmu-glm-5.3
ENV ILMU_BASE_URL=${ILMU_BASE_URL} \
    ILMU_API_KEY=${ILMU_API_KEY} \
    ILMU_MODEL=${ILMU_MODEL} \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---- Runtime ----
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs

# Standalone output: server.js + minimal node_modules; static assets copied separately
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
