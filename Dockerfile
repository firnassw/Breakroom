# Coping Corner server (Kartu 24 multiplayer) — Hugging Face Spaces (Docker SDK).
# Zero runtime dependencies: runtime stage hanya Node + server + dist hasil build.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production PORT=7860
COPY package.json ./
COPY --from=build /app/dist ./dist
COPY server ./server
COPY game24/src ./game24/src
EXPOSE 7860
CMD ["node", "server/index.ts"]
