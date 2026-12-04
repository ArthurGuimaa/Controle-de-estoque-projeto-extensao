# ---------- build ----------
FROM node:22-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL=/api
ARG VITE_NOME_ATELIE="Ateliê de Costura"
ARG VITE_CONTATO_ATELIE=""
ENV VITE_API_URL=$VITE_API_URL VITE_NOME_ATELIE=$VITE_NOME_ATELIE VITE_CONTATO_ATELIE=$VITE_CONTATO_ATELIE
RUN npm run build

# ---------- servidor web ----------
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
