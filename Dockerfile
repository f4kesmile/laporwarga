FROM node:24-alpine AS frontend-builder

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build


FROM serversideup/php:8.5-fpm-nginx

WORKDIR /var/www/html

ENV WEB_DOCUMENT_ROOT=/var/www/html/public \
    PHP_OPCACHE_ENABLE=1

COPY --chown=www-data:www-data . /var/www/html

COPY --from=frontend-builder --chown=www-data:www-data /app/public /var/www/html/public

USER www-data

RUN composer install --no-dev --optimize-autoloader --no-interaction