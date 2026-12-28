FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

COPY --chown=node:node . .
RUN mkdir -p /app/cache /app/exports && chown -R node:node /app/cache /app/exports

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=4173 \
    ALLOW_REMOTE=1 \
    STATIC_CACHE_MB=256

USER node
EXPOSE 4173
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -qO- http://127.0.0.1:4173/api/health || exit 1
CMD ["node", "cluster-server.js"]
