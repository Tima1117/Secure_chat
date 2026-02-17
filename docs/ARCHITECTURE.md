# SecureChat - Архитектура системы

## Обзор

SecureChat - это полнофункциональный мессенджер с end-to-end шифрованием, состоящий из трех основных компонентов:

1. **Backend** - Node.js сервер с REST API и WebSocket
2. **Frontend** - React веб-приложение
3. **Mobile** - React Native приложение для iOS и Android

## Архитектурная диаграмма

```
┌─────────────────┐         ┌─────────────────┐
│  Web Frontend   │         │ Mobile Apps     │
│  (React + TS)   │         │ (React Native)  │
└────────┬────────┘         └────────┬────────┘
         │                           │
         │  HTTP/WebSocket           │
         │                           │
         └───────────┬───────────────┘
                     │
         ┌───────────▼───────────┐
         │   Backend Server      │
         │   (Node.js/Express)   │
         │   + Socket.io         │
         └───────────┬───────────┘
                     │
         ┌───────────┴───────────┐
         │                       │
    ┌────▼─────┐         ┌──────▼──────┐
    │PostgreSQL│         │   Redis     │
    │ Database │         │   Cache     │
    └──────────┘         └─────────────┘
         │
    ┌────▼─────┐
    │  MinIO   │
    │  Storage │
    └──────────┘
```

## Backend архитектура

### Технологический стек

- **Runtime**: Node.js 20+
- **Framework**: Express.js
- **WebSocket**: Socket.io
- **Database**: PostgreSQL 15+
- **Cache**: Redis 7+
- **Storage**: MinIO (S3-compatible)
- **Authentication**: JWT + bcrypt
- **Validation**: Joi

### Структура директорий

```
backend/
├── src/
│   ├── config/           # Конфигурации (DB, Redis, MinIO)
│   ├── controllers/      # Контроллеры API
│   ├── models/           # Модели данных
│   ├── routes/           # Маршруты API
│   ├── middleware/       # Middleware (auth, validation, upload)
│   ├── services/         # Бизнес-логика
│   ├── socket/           # WebSocket обработчики
│   ├── utils/            # Утилиты
│   └── server.js         # Точка входа
├── uploads/              # Временные файлы
└── package.json
```

### База данных

#### Таблицы

1. **users** - Пользователи
   - id, username, email, phone, password_hash
   - display_name, avatar_url, bio
   - public_key (для E2E шифрования)
   - is_online, last_seen

2. **chats** - Чаты
   - id, type (private/group/channel)
   - name, description, avatar_url
   - created_by, created_at

3. **chat_members** - Участники чатов
   - id, chat_id, user_id
   - role (admin/moderator/member)

4. **messages** - Сообщения
   - id, chat_id, sender_id
   - content, encrypted_content
   - type (text/image/video/audio/file/voice/sticker/gif)
   - file_url, file_name, file_size
   - reply_to, forwarded_from
   - is_edited, is_deleted

5. **message_reads** - Прочитанные сообщения
   - id, message_id, user_id, read_at

6. **verification_codes** - Коды подтверждения
   - id, email/phone, code, expires_at

7. **refresh_tokens** - Refresh токены
   - id, user_id, token, expires_at

### API Endpoints

Все endpoints документированы в [API.md](API.md)

**Группы endpoints:**
- `/api/auth/*` - Аутентификация
- `/api/users/*` - Управление пользователями
- `/api/chats/*` - Управление чатами
- `/api/messages/*` - Сообщения

### WebSocket события

**Client -> Server:**
- `chat:join` - Присоединиться к чату
- `message:send` - Отправить сообщение
- `typing:start/stop` - Индикатор печати
- `message:read` - Прочитать сообщение

**Server -> Client:**
- `message:new` - Новое сообщение
- `message:edited` - Редактирование
- `message:deleted` - Удаление
- `typing:start/stop` - Кто-то печатает
- `user:online/offline` - Статус пользователя

### Безопасность

1. **Аутентификация**: JWT токены (access + refresh)
2. **Хеширование паролей**: bcrypt с 10 раундами
3. **E2E шифрование**: RSA-2048 для личных чатов
4. **Rate limiting**: 100 запросов за 15 минут
5. **CORS**: Настраиваемые origins
6. **Валидация**: Joi schemas для всех входных данных
7. **Helmet**: Защита HTTP заголовков

## Frontend архитектура

### Технологический стек

- **Framework**: React 18
- **Language**: TypeScript
- **Build Tool**: Vite
- **State Management**: Zustand
- **Routing**: React Router
- **Styling**: Tailwind CSS
- **HTTP Client**: Axios
- **WebSocket**: Socket.io-client
- **Encryption**: Web Crypto API

### Структура директорий

```
frontend/
├── src/
│   ├── components/       # Переиспользуемые компоненты
│   ├── pages/            # Страницы
│   ├── services/         # API и Socket сервисы
│   ├── store/            # Zustand stores
│   ├── utils/            # Утилиты
│   ├── types/            # TypeScript типы
│   ├── App.tsx           # Главный компонент
│   └── main.tsx          # Точка входа
├── public/
└── package.json
```

### State Management (Zustand)

**Stores:**
1. **authStore** - Аутентификация и пользователь
2. **chatStore** - Чаты и сообщения
3. **themeStore** - Темная/светлая тема

### Компоненты

**Основные компоненты:**
- `ChatList` - Список чатов
- `ChatWindow` - Окно чата с сообщениями
- `MessageBubble` - Пузырь сообщения
- `MessageInput` - Ввод сообщения
- `Avatar` - Аватар пользователя
- `ThemeToggle` - Переключатель темы

### E2E Шифрование

**Реализация:**
1. При регистрации генерируется пара ключей RSA-2048
2. Публичный ключ отправляется на сервер
3. Приватный ключ хранится локально (localStorage)
4. Для шифрования сообщения:
   - Получить публичный ключ получателя
   - Зашифровать сообщение публичным ключом
   - Отправить зашифрованное сообщение
5. Для расшифровки:
   - Получить зашифрованное сообщение
   - Расшифровать приватным ключом

**Для групповых чатов:**
- Используется симметричное шифрование AES-256
- Ключ группы шифруется публичными ключами участников

### Темная тема

**Реализация:**
- Tailwind CSS с `dark:` классами
- Zustand store для управления темой
- Сохранение в localStorage
- Автоматическое определение системной темы

## Mobile архитектура

### Технологический стек

- **Framework**: React Native 0.73
- **Language**: TypeScript
- **Navigation**: React Navigation
- **State Management**: Zustand
- **Storage**: AsyncStorage
- **HTTP Client**: Axios
- **WebSocket**: Socket.io-client

### Структура директорий

```
mobile/
├── src/
│   ├── screens/          # Экраны
│   ├── components/       # Компоненты
│   ├── navigation/       # Навигация
│   ├── services/         # API и Socket
│   ├── store/            # Zustand stores
│   ├── utils/            # Утилиты
│   └── types/            # TypeScript типы
├── android/              # Android нативный код
├── ios/                  # iOS нативный код
├── App.tsx
└── package.json
```

### Экраны

1. **LoginScreen** - Вход
2. **RegisterScreen** - Регистрация
3. **ChatListScreen** - Список чатов
4. **ChatScreen** - Чат с сообщениями

### Особенности Mobile

- Оптимизация для сенсорных устройств
- Push-уведомления (FCM/APNS)
- Кэширование изображений
- Оффлайн режим
- Биометрическая аутентификация

## Масштабирование

### Горизонтальное масштабирование

1. **Backend**: Несколько инстансов за load balancer
2. **Redis**: Redis Cluster для распределенного кэша
3. **PostgreSQL**: Репликация master-slave
4. **MinIO**: Распределенный режим

### Вертикальное масштабирование

- Увеличение ресурсов серверов
- Оптимизация запросов к БД
- Индексы в PostgreSQL
- Connection pooling

### CDN

- Статические файлы через CDN
- Медиа-файлы через CDN
- Кэширование на edge серверах

## Мониторинг

### Метрики

- CPU, Memory, Disk usage
- Request rate, Response time
- WebSocket connections
- Database queries
- Error rate

### Логирование

- Structured logging (JSON)
- Log levels (error, warn, info, debug)
- Centralized log aggregation

### Alerting

- Slack/Telegram уведомления
- Email alerts
- PagerDuty для критических инцидентов

## Deployment

См. [DEPLOYMENT.md](DEPLOYMENT.md) для деталей по развертыванию.

## Будущие улучшения

1. **Видео/аудио звонки** - WebRTC
2. **Истории (Stories)** - Временный контент
3. **Боты** - API для разработчиков
4. **Каналы** - Broadcast сообщения
5. **Реакции на сообщения** - Emoji реакции
6. **Папки чатов** - Организация чатов
7. **Расширенный поиск** - Elasticsearch
8. **Аналитика** - Метрики использования
