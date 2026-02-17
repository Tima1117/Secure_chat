# Руководство по развертыванию SecureChat

## Развертывание в продакшене

### Подготовка

1. **Сервер**
   - Ubuntu 22.04 LTS или выше
   - Минимум 4GB RAM, 2 CPU cores
   - 50GB+ дискового пространства
   - Статический IP адрес
   - Доменное имя

2. **Требования**
   - Node.js 20+
   - PostgreSQL 15+
   - Redis 7+
   - Nginx
   - SSL сертификат (Let's Encrypt)
   - Docker (опционально)

### Вариант 1: Docker Compose (рекомендуется)

#### 1. Установка Docker

```bash
# Обновление системы
sudo apt update && sudo apt upgrade -y

# Установка Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Установка Docker Compose
sudo apt install docker-compose-plugin
```

#### 2. Подготовка проекта

```bash
# Клонирование репозитория
git clone <repository-url>
cd TG

# Создание .env файлов
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

#### 3. Настройка environment variables

**backend/.env:**
```env
NODE_ENV=production
PORT=3001
HOST=0.0.0.0

DATABASE_URL=postgresql://securechat:STRONG_PASSWORD@postgres:5432/securechat
REDIS_URL=redis://redis:6379

JWT_SECRET=ОЧЕНЬ_ДЛИННЫЙ_СЛУЧАЙНЫЙ_СЕКРЕТ_МИНИМУМ_64_СИМВОЛА
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

MINIO_ENDPOINT=minio
MINIO_PORT=9000
MINIO_USE_SSL=false
MINIO_ACCESS_KEY=СЛУЧАЙНЫЙ_КЛЮЧ
MINIO_SECRET_KEY=СЛУЧАЙНЫЙ_СЕКРЕТ

BCRYPT_ROUNDS=12
MAX_FILE_SIZE=52428800

CORS_ORIGIN=https://yourdomain.com
```

**frontend/.env:**
```env
VITE_API_URL=https://api.yourdomain.com
VITE_WS_URL=wss://api.yourdomain.com
```

#### 4. Запуск с Docker Compose

```bash
# Сборка и запуск
docker-compose up -d

# Проверка логов
docker-compose logs -f

# Остановка
docker-compose down
```

### Вариант 2: Ручное развертывание

#### 1. Установка зависимостей

```bash
# Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# PostgreSQL
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Redis
sudo apt install redis-server
sudo systemctl start redis-server
sudo systemctl enable redis-server

# Nginx
sudo apt install nginx
sudo systemctl start nginx
sudo systemctl enable nginx
```

#### 2. Настройка PostgreSQL

```bash
sudo -u postgres psql

CREATE DATABASE securechat;
CREATE USER securechat WITH ENCRYPTED PASSWORD 'STRONG_PASSWORD';
GRANT ALL PRIVILEGES ON DATABASE securechat TO securechat;
\q
```

#### 3. Сборка Backend

```bash
cd backend
npm install --production
npm run db:migrate  # Инициализация БД
```

#### 4. Настройка PM2 для Backend

```bash
# Установка PM2
sudo npm install -g pm2

# Запуск backend
pm2 start src/server.js --name securechat-backend

# Автозапуск при перезагрузке
pm2 startup
pm2 save
```

#### 5. Сборка Frontend

```bash
cd ../frontend
npm install
npm run build

# Копирование в директорию Nginx
sudo cp -r dist /var/www/securechat
```

#### 6. Настройка Nginx

Создайте файл `/etc/nginx/sites-available/securechat`:

```nginx
# Backend API
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # WebSocket
    location /socket.io/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# Frontend
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    root /var/www/securechat;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Кэширование статики
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

Активируйте конфигурацию:

```bash
sudo ln -s /etc/nginx/sites-available/securechat /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

#### 7. Установка SSL (Let's Encrypt)

```bash
# Установка Certbot
sudo apt install certbot python3-certbot-nginx

# Получение сертификата
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com -d api.yourdomain.com

# Автообновление сертификата
sudo certbot renew --dry-run
```

### Настройка MinIO

```bash
# Установка MinIO
wget https://dl.min.io/server/minio/release/linux-amd64/minio
chmod +x minio
sudo mv minio /usr/local/bin/

# Создание директории для данных
sudo mkdir -p /data/minio

# Создание systemd сервиса
sudo nano /etc/systemd/system/minio.service
```

Содержимое `minio.service`:

```ini
[Unit]
Description=MinIO
Documentation=https://docs.min.io
Wants=network-online.target
After=network-online.target

[Service]
User=minio
Group=minio
Environment="MINIO_ROOT_USER=ВАШИ_КЛЮЧИ"
Environment="MINIO_ROOT_PASSWORD=ВАШ_СЕКРЕТ"
ExecStart=/usr/local/bin/minio server /data/minio --console-address ":9001"
Restart=always
LimitNOFILE=65536

[Install]
WantedBy=multi-user.target
```

Запуск MinIO:

```bash
sudo useradd -r minio
sudo chown -R minio:minio /data/minio
sudo systemctl daemon-reload
sudo systemctl start minio
sudo systemctl enable minio
```

## Мониторинг

### Установка мониторинга

```bash
# PM2 мониторинг
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7

# Системный мониторинг
sudo apt install htop iotop nethogs
```

### Логи

```bash
# Backend логи
pm2 logs securechat-backend

# Nginx логи
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# PostgreSQL логи
sudo tail -f /var/log/postgresql/postgresql-15-main.log
```

## Резервное копирование

### PostgreSQL

```bash
# Создание backup скрипта
sudo nano /usr/local/bin/backup-securechat.sh
```

```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/securechat"
mkdir -p $BACKUP_DIR

# Backup PostgreSQL
pg_dump -U securechat securechat | gzip > $BACKUP_DIR/db_$DATE.sql.gz

# Backup MinIO data
tar -czf $BACKUP_DIR/minio_$DATE.tar.gz /data/minio

# Удаление старых backup (старше 30 дней)
find $BACKUP_DIR -type f -mtime +30 -delete

echo "Backup completed: $DATE"
```

```bash
sudo chmod +x /usr/local/bin/backup-securechat.sh

# Добавление в cron (ежедневно в 2:00)
sudo crontab -e
0 2 * * * /usr/local/bin/backup-securechat.sh
```

## Обновление

### Backend обновление

```bash
cd backend
git pull
npm install --production
pm2 restart securechat-backend
```

### Frontend обновление

```bash
cd frontend
git pull
npm install
npm run build
sudo rm -rf /var/www/securechat/*
sudo cp -r dist/* /var/www/securechat/
```

### Миграция базы данных

```bash
cd backend
npm run db:migrate
```

## Безопасность

### Firewall

```bash
# UFW
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable
```

### Fail2ban

```bash
sudo apt install fail2ban
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

### Регулярные обновления

```bash
# Автоматические обновления безопасности
sudo apt install unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
```

## Масштабирование

### Load Balancer (Nginx)

Для нескольких backend инстансов:

```nginx
upstream backend {
    least_conn;
    server 127.0.0.1:3001;
    server 127.0.0.1:3002;
    server 127.0.0.1:3003;
}

server {
    location / {
        proxy_pass http://backend;
    }
}
```

### Redis Cluster

Для высокой доступности настройте Redis Cluster.

### PostgreSQL Репликация

Настройте master-slave репликацию для чтения.

## Устранение неполадок

### Проверка статуса сервисов

```bash
# Backend
pm2 status

# PostgreSQL
sudo systemctl status postgresql

# Redis
sudo systemctl status redis-server

# Nginx
sudo systemctl status nginx

# MinIO
sudo systemctl status minio
```

### Проверка портов

```bash
sudo netstat -tulpn | grep LISTEN
```

### Проверка дискового пространства

```bash
df -h
```

### Очистка логов

```bash
# Очистка PM2 логов
pm2 flush

# Очистка системных логов
sudo journalctl --vacuum-time=7d
```

## Производительность

### Оптимизация PostgreSQL

Отредактируйте `/etc/postgresql/15/main/postgresql.conf`:

```ini
shared_buffers = 256MB
effective_cache_size = 1GB
maintenance_work_mem = 64MB
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100
random_page_cost = 1.1
effective_io_concurrency = 200
work_mem = 4MB
min_wal_size = 1GB
max_wal_size = 4GB
```

### Оптимизация Nginx

```nginx
worker_processes auto;
worker_connections 1024;

gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json;
```

## Контакты поддержки

Для вопросов по развертыванию создайте issue в репозитории.
