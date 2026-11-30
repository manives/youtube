FROM php:8.2-apache

# Definir diretório de trabalho
WORKDIR /var/www/html

# Habilitar mod_rewrite e mod_headers do Apache
RUN a2enmod rewrite headers expires

# Definir ServerName globalmente para evitar aviso
RUN echo "ServerName localhost" >> /etc/apache2/apache2.conf

# Instalar dependências do sistema
RUN apt-get update && apt-get install -y \
    git \
    curl \
    libpng-dev \
    libonig-dev \
    libxml2-dev \
    zip \
    unzip \
    libzip-dev \
    libfreetype6-dev \
    libjpeg62-turbo-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j$(nproc) \
    pdo_mysql \
    mbstring \
    exif \
    pcntl \
    bcmath \
    gd \
    zip \
    opcache \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# Instalar Composer
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

# Copiar arquivos de configuração
COPY php.ini /usr/local/etc/php/conf.d/custom.ini
COPY apache.conf /etc/apache2/sites-available/000-default.conf

# Habilitar site padrão
RUN a2ensite 000-default.conf

# Copiar código da aplicação
COPY . /var/www/html

# Definir permissões
RUN chown -R www-data:www-data /var/www/html \
    && chmod -R 755 /var/www/html/storage \
    && chmod -R 755 /var/www/html/bootstrap/cache

# Expor porta
EXPOSE 80

# Comando padrão
CMD ["apache2-foreground"]

