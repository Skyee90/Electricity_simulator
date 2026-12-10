FROM node:22-alpine AS client
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY frontend frontend
COPY index.html vite.config.ts tsconfig.json ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && mkdir -p /data
COPY backend backend
COPY --from=client /app/dist dist
ENV PORT=8000 CITY_DB=/data/gridgrove.sqlite3
EXPOSE 8000
CMD ["sh","-c","exec uvicorn backend.main:app --host 0.0.0.0 --port \"$PORT\""]

