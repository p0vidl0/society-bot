# syntax=docker/dockerfile:1
FROM node:24-alpine AS build

RUN corepack enable && corepack prepare pnpm@10.33.0 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile || pnpm install

COPY tsconfig.json ./
COPY src ./src
COPY config ./config

RUN pnpm run build

FROM node:24-alpine

RUN corepack enable && corepack prepare pnpm@10.33.0 --activate

WORKDIR /app

ENV NODE_ENV=production
ENV SCENARIOS_CONFIG_PATH=/app/config/scenarios.yaml
ENV DATABASE_PATH=/app/data/submissions.db

COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile --prod || pnpm install --prod

COPY --from=build /app/dist ./dist
COPY config ./config

CMD ["node", "dist/index.js"]
