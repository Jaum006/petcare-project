FROM node:24-bookworm-slim AS compilacao
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
COPY prisma ./prisma
RUN npm ci --no-fund \
  && npx --no-install prisma generate --schema prisma/postgresql/schema.prisma
COPY tsconfig.json ./
COPY src ./src
COPY scripts ./scripts
RUN npm run build

FROM node:24-bookworm-slim AS api
WORKDIR /app
ENV NODE_ENV=production
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY --from=compilacao --chown=node:node /app/package*.json ./
COPY --from=compilacao --chown=node:node /app/node_modules ./node_modules
COPY --from=compilacao --chown=node:node /app/dist ./dist
COPY --from=compilacao --chown=node:node /app/prisma ./prisma
COPY --from=compilacao --chown=node:node /app/scripts ./scripts
COPY --from=compilacao --chown=node:node /app/src ./src
USER node
EXPOSE 3333
CMD ["npm", "start"]
