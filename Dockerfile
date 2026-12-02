# Serwer zespołu (tryb bez Electrona). Budowanie: docker compose build
FROM node:20-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --omit=dev --ignore-scripts=false && npm cache clean --force
COPY server.js ./
COPY public ./public
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 DB_FILE=/data/data.db UPLOAD_DIR=/data/storage TRUST_PROXY=1
VOLUME ["/data"]
EXPOSE 3000
CMD ["node","server.js"]
