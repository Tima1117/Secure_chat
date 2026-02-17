# Руководство по установке SecureChat

## Системные требования

### Общие требования
- Node.js 20.x или выше
- npm 9.x или выше
- Git

### Backend требования
- PostgreSQL 15 или выше
- Redis 7 или выше
- MinIO (или S3-совместимое хранилище)

### Mobile требования
- Xcode 14+ (для iOS)
- Android Studio (для Android)
- CocoaPods (для iOS)

## Установка

### 1. Клонирование репозитория

```bash
git clone <repository-url>
cd TG
```

### 2. Установка Backend

```bash
cd backend
npm install
```

#### Настройка окружения

Создайте файл `.env` из примера:

```bash
cp .env.example .env
```

Отредактируйте `.env` файл:

```env
# Server
NODE_ENV=development
PORT=3001
HOST=0.0.0.0

# Database
DATABASE_URL=postgresql://securechat:securechat_password@localhost:5432/securechat

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=ваш-секретный-ключ-измените-в-продакшене
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

# MinIO / S3
MINIO_ENDPOINT=localhost
MINIO_PORT=9000
MINIO_USE_SSL=false
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
MINIO_BUCKET=securechat

# Security
BCRYPT_ROUNDS=10
MAX_FILE_SIZE=52428800

# CORS
CORS_ORIGIN=http://localhost:3000
```

#### Установка PostgreSQL

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

**macOS:**
```bash
brew install postgresql@15
brew services start postgresql@15
```

Создайте базу данных:

```bash
sudo -u postgres psql
CREATE DATABASE securechat;
CREATE USER securechat WITH PASSWORD 'securechat_password';
GRANT ALL PRIVILEGES ON DATABASE securechat TO securechat;
\q
```

#### Установка Redis

**Ubuntu/Debian:**
```bash
sudo apt install redis-server
sudo systemctl start redis-server
sudo systemctl enable redis-server
```

**macOS:**
```bash
brew install redis
brew services start redis
```

#### Установка MinIO

**Docker (рекомендуется):**
```bash
docker run -d \
  -p 9000:9000 \
  -p 9001:9001 \
  --name minio \
  -e "MINIO_ROOT_USER=minioadmin" \
  -e "MINIO_ROOT_PASSWORD=minioadmin" \
  minio/minio server /data --console-address ":9001"
```

**Или установите локально:**
```bash
# Ubuntu/Debian
wget https://dl.min.io/server/minio/release/linux-amd64/minio
chmod +x minio
sudo mv minio /usr/local/bin/
minio server /data
```

### 3. Установка Frontend

```bash
cd ../frontend
npm install
```

Создайте файл `.env`:

```bash
cp .env.example .env
```

Отредактируйте `.env`:

```env
VITE_API_URL=http://localhost:3001
VITE_WS_URL=ws://localhost:3001
```

### 4. Установка Mobile (опционально)

```bash
cd ../mobile
npm install
```

**Для iOS:**
```bash
cd ios
pod install
cd ..
```

**Для Android:**
Убедитесь, что Android SDK установлен через Android Studio.

## Запуск

### Вариант 1: Использование Docker Compose (рекомендуется)

```bash
# Из корневой директории проекта
docker-compose up -d
```

Это запустит:
- PostgreSQL на порту 5432
- Redis на порту 6379
- MinIO на портах 9000 (API) и 9001 (консоль)
- Backend на порту 3001
- Frontend на порту 3000

### Вариант 2: Ручной запуск

#### Запуск Backend

```bash
cd backend
npm run dev
```

Backend будет доступен на `http://localhost:3001`

#### Запуск Frontend

```bash
cd frontend
npm run dev
```

Frontend будет доступен на `http://localhost:3000`

#### Запуск Mobile

**iOS:**
```bash
cd mobile
npm run ios
```

**Android:**
```bash
cd mobile
npm run android
```

## Проверка установки

1. Откройте браузер и перейдите на `http://localhost:3000`
2. Зарегистрируйте новый аккаунт
3. Создайте чат и отправьте сообщение
4. Проверьте, что сообщение отправляется и получается в реальном времени

## Устранение неполадок

### Backend не запускается

**Проблема:** Ошибка подключения к PostgreSQL
```
Решение: Проверьте, что PostgreSQL запущен и DATABASE_URL правильный
sudo systemctl status postgresql
```

**Проблема:** Ошибка подключения к Redis
```
Решение: Проверьте, что Redis запущен
sudo systemctl status redis-server
```

### Frontend не может подключиться к Backend

**Проблема:** CORS ошибки
```
Решение: Проверьте, что CORS_ORIGIN в backend/.env соответствует URL frontend
```

### Mobile приложение не собирается

**iOS:**
```bash
cd ios
pod deintegrate
pod install
```

**Android:**
```bash
cd android
./gradlew clean
```

## Следующие шаги

- Прочитайте [API Documentation](API.md)
- Изучите [Architecture](ARCHITECTURE.md)
- Настройте [Deployment](DEPLOYMENT.md) для продакшена
