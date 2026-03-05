FROM node:22 AS builder

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci && npm install pino-pretty

COPY tsconfig.json .
COPY src/ src/
RUN npx tsc

# ---- Runtime ----
FROM node:22-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends libstdc++6 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --from=builder /app/dist dist/
COPY --from=builder /app/node_modules node_modules/
COPY package.json .

RUN mkdir -p data

CMD ["node", "dist/app.js"]
