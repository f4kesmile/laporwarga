FROM serversideup/php:8.5-fpm-nginx

# Change to root to install Node.js (for asset building)
USER root

# Install Node.js 24 (LTS) (Required for Vite/Inertia)
RUN apt-get update \
    && apt-get install -y curl gnupg \
    && curl -fsSL https://deb.nodesource.com/setup_24.x | bash - \
    && apt-get install -y nodejs \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Switch back to the default user 'www-data'
USER www-data

# Set the document root to the public folder (already default in this image, but good to be explicit)
ENV WEB_DOCUMENT_ROOT=/var/www/html/public

# Copy the application code
COPY --chown=www-data:www-data . /var/www/html

# Install Composer dependencies (optimizing for production)
RUN composer install --no-dev --optimize-autoloader --no-interaction

# Build Frontend Assets (Vite)
RUN npm install \
    && npm run build \
    && rm -rf node_modules
