FROM node:24-bookworm-slim AS build
WORKDIR /app
ENV NX_DAEMON=false NX_NO_CLOUD=true
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG MEDIA_CDN_URL
ARG GA4_MEASUREMENT_ID
ARG ADSENSE_PUBLISHER_ID
RUN npm exec nx -- run catalog-domain:validate && node tools/prepare-media-urls.mjs && npm exec nx -- run-many -t build

FROM node:24-bookworm-slim AS api
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/dist/apps/api/package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY --from=build /app/dist/apps/api/main.js ./
USER node
EXPOSE 3000
CMD ["node","main.js"]

FROM node:24-bookworm-slim AS web
ENV NODE_ENV=production PORT=4000
WORKDIR /app
COPY --from=build /app/dist/apps/web ./
USER node
EXPOSE 4000
CMD ["node","server/server.mjs"]
