# SecureChat - Защищенный мессенджер

Современный мессенджер с end-to-end шифрованием, веб и мобильными приложениями.

## 🚀 Возможности

### Базовые функции
- ✅ Регистрация/авторизация (SMS/Email)
- ✅ Личные чаты
- ✅ Групповые чаты
- ✅ Отправка текста, фото, видео, файлов
- ✅ Голосовые сообщения
- ✅ Статусы "онлайн", "печатает..."
- ✅ Push-уведомления

### Функции средней сложности
- ✅ Поиск по сообщениям
- ✅ Редактирование/удаление сообщений
- ✅ Ответы (reply) и пересылка
- ✅ Стикеры и GIF
- ✅ Синхронизация между устройствами

### Продвинутые функции
- ✅ End-to-end шифрование (E2EE)
- ✅ Темная тема
- ✅ Адаптивный дизайн

## 📁 Структура проекта

```
TG/
├── backend/           # Node.js + Express + Socket.io
├── frontend/          # React + TypeScript
├── mobile/            # React Native
├── docker/            # Docker конфигурации
└── docs/              # Документация
```

## 🛠 Технологический стек

### Backend
- **Runtime**: Node.js 20+
- **Framework**: Express.js
- **WebSocket**: Socket.io
- **Database**: PostgreSQL 15+
- **Cache**: Redis 7+
- **Authentication**: JWT + bcrypt
- **File Storage**: MinIO (S3-compatible)
- **Encryption**: Node Crypto (E2EE)

### Frontend (Web)
- **Framework**: React 18+
- **Language**: TypeScript
- **State Management**: Zustand
- **Styling**: Tailwind CSS
- **WebSocket**: Socket.io-client
- **Encryption**: Web Crypto API
- **File Upload**: React Dropzone
- **Audio Recording**: RecordRTC
- **Notifications**: Web Push API

### Mobile
- **Framework**: React Native
- **Language**: TypeScript
- **Navigation**: React Navigation
- **State**: Zustand
- **Storage**: AsyncStorage + SQLite

## 🚀 Быстрый старт

### Требования
- Node.js 20+
- PostgreSQL 15+
- Redis 7+
- Docker (опционально)

### Установка

1. **Клонируйте репозиторий**
```bash
git clone <repository-url>
cd TG
```

2. **Backend**
```bash
cd backend
npm install
cp .env.example .env
# Настройте .env файл
npm run dev
```

3. **Frontend**
```bash
cd frontend
npm install
cp .env.example .env
# Настройте .env файл
npm run dev
```

4. **Mobile**
```bash
cd mobile
npm install
# iOS
cd ios && pod install && cd ..
npm run ios
# Android
npm run android
```

### Docker (рекомендуется)

```bash
docker-compose up -d
```

## 📖 Документация

Подробная документация доступна в папке `docs/`:
- [API Documentation](docs/API.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Security](docs/SECURITY.md)
- [Deployment](docs/DEPLOYMENT.md)

## 🔒 Безопасность

- End-to-end шифрование для всех сообщений
- Хеширование паролей с bcrypt
- JWT токены для аутентификации
- HTTPS/WSS для всех соединений
- Rate limiting для защиты от DDoS

## 📝 Лицензия

MIT License

## 👥 Разработка

Проект создан как альтернатива зарубежным мессенджерам для использования в России.

## 🤝 Вклад в проект

Приветствуются pull requests и issues!

---

**Статус**: В разработке 🚧
