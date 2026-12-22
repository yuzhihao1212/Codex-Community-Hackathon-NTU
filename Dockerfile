# The Cloud Run image. Netlify doesn't use this file: it builds from netlify.toml.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
# Dev packages stay: next start reads next.config.ts, which needs typescript.
COPY --from=build /app/package.json /app/next.config.ts ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
# Cases are kept as files here. Cloud Run's disk is memory, so they last only as long as the instance.
ENV STORE=file DATA_DIR=/tmp/point-of-you
USER node
# Cloud Run sets PORT; next start reads it.
CMD ["node_modules/.bin/next", "start"]
