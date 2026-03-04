FROM node:22-slim

WORKDIR /app

COPY package.json .
RUN npm install --omit=dev && npm install pino-pretty

COPY tsconfig.json .
COPY src/ src/
RUN npx tsc

CMD ["node", "dist/app.js"]
