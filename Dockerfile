# Uygulamayı derler, durağan dosyaları nginx ile sunar. Çalıştırma: `docker compose up -d --build`.
# Testler burada çalışmaz (docs/test.md).
FROM node:26-alpine AS derleme
WORKDIR /uygulama
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Kök kullanıcı olmadan çalışan, eklentisiz nginx; 8080'i dinler. Yamalar imajdan önce Alpine deposuna
# gelir, `apk upgrade` onları alır. Tazelemek için: `docker compose build --pull --no-cache`.
FROM nginxinc/nginx-unprivileged:mainline-alpine-slim
USER root
RUN apk upgrade --no-cache
USER 101
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=derleme /uygulama/dist /usr/share/nginx/html
