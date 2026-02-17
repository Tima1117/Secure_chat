# SecureChat API Documentation

## Base URL

```
http://localhost:3001/api
```

## Authentication

Все защищенные endpoints требуют JWT токен в заголовке:

```
Authorization: Bearer <access_token>
```

## Endpoints

### Authentication

#### POST /auth/register

Регистрация нового пользователя.

**Request Body:**
```json
{
  "username": "string (required, 3-50 chars)",
  "email": "string (optional)",
  "phone": "string (optional)",
  "password": "string (required, min 8 chars)",
  "displayName": "string (optional)",
  "publicKey": "string (optional)"
}
```

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "username": "string",
    "email": "string",
    "display_name": "string",
    "avatar_url": "string",
    "public_key": "string",
    "created_at": "timestamp"
  },
  "accessToken": "string",
  "refreshToken": "string"
}
```

#### POST /auth/login

Вход в систему.

**Request Body:**
```json
{
  "username": "string (or email or phone)",
  "password": "string"
}
```

**Response:** Same as register

#### POST /auth/refresh

Обновление access token.

**Request Body:**
```json
{
  "refreshToken": "string"
}
```

**Response:**
```json
{
  "accessToken": "string",
  "refreshToken": "string"
}
```

#### POST /auth/logout

Выход из системы.

**Request Body:**
```json
{
  "refreshToken": "string"
}
```

#### GET /auth/me

Получить текущего пользователя. Требует авторизации.

**Response:**
```json
{
  "user": { /* user object */ }
}
```

### Users

#### GET /users/search

Поиск пользователей. Требует авторизации.

**Query Parameters:**
- `query` (string, required): Поисковый запрос
- `limit` (number, optional): Лимит результатов (default: 20)

**Response:**
```json
{
  "users": [
    {
      "id": "uuid",
      "username": "string",
      "display_name": "string",
      "avatar_url": "string",
      "bio": "string"
    }
  ]
}
```

#### GET /users/:userId

Получить профиль пользователя. Требует авторизации.

**Response:**
```json
{
  "user": { /* user object */ }
}
```

#### PUT /users/profile

Обновить свой профиль. Требует авторизации.

**Request Body:**
```json
{
  "displayName": "string (optional)",
  "bio": "string (optional)",
  "publicKey": "string (optional)"
}
```

#### POST /users/avatar

Загрузить аватар. Требует авторизации.

**Request:** multipart/form-data
- `file`: Image file

**Response:**
```json
{
  "user": { /* updated user */ },
  "avatarUrl": "string"
}
```

#### GET /users/:userId/public-key

Получить публичный ключ пользователя для E2E шифрования.

**Response:**
```json
{
  "publicKey": "string"
}
```

### Chats

#### POST /chats

Создать новый чат. Требует авторизации.

**Request Body:**
```json
{
  "type": "private | group | channel",
  "name": "string (optional for private)",
  "description": "string (optional)",
  "memberIds": ["uuid", "uuid"]
}
```

**Response:**
```json
{
  "chat": {
    "id": "uuid",
    "type": "string",
    "name": "string",
    "description": "string",
    "avatar_url": "string",
    "created_by": "uuid",
    "created_at": "timestamp"
  }
}
```

#### GET /chats

Получить все чаты пользователя. Требует авторизации.

**Response:**
```json
{
  "chats": [
    {
      "id": "uuid",
      "type": "string",
      "name": "string",
      "members": [/* members */],
      "last_message": {
        "content": "string",
        "type": "string",
        "created_at": "timestamp",
        "sender_name": "string"
      }
    }
  ]
}
```

#### GET /chats/:chatId

Получить информацию о чате. Требует авторизации.

**Response:**
```json
{
  "chat": { /* chat object with members */ }
}
```

#### PUT /chats/:chatId

Обновить чат. Требует авторизации.

**Request Body:**
```json
{
  "name": "string (optional)",
  "description": "string (optional)",
  "avatarUrl": "string (optional)"
}
```

#### POST /chats/:chatId/members

Добавить участника в чат. Требует авторизации.

**Request Body:**
```json
{
  "userId": "uuid"
}
```

#### DELETE /chats/:chatId/members/:userId

Удалить участника из чата. Требует авторизации.

#### POST /chats/:chatId/leave

Покинуть чат. Требует авторизации.

#### DELETE /chats/:chatId

Удалить чат. Требует авторизации (только создатель).

### Messages

#### POST /messages

Отправить сообщение. Требует авторизации.

**Request:** multipart/form-data
- `chatId`: uuid
- `content`: string (optional)
- `encryptedContent`: string (optional)
- `type`: text | image | video | audio | file | voice | sticker | gif
- `replyTo`: uuid (optional)
- `file`: File (optional)

**Response:**
```json
{
  "message": {
    "id": "uuid",
    "chat_id": "uuid",
    "sender": {
      "id": "uuid",
      "username": "string",
      "display_name": "string",
      "avatar_url": "string"
    },
    "content": "string",
    "type": "string",
    "file_url": "string",
    "reply_message": { /* optional */ },
    "is_edited": false,
    "created_at": "timestamp"
  }
}
```

#### GET /messages/chat/:chatId

Получить сообщения чата. Требует авторизации.

**Query Parameters:**
- `limit` (number, optional): Default 50
- `offset` (number, optional): Default 0

**Response:**
```json
{
  "messages": [/* array of messages */]
}
```

#### PUT /messages/:messageId

Редактировать сообщение. Требует авторизации.

**Request Body:**
```json
{
  "content": "string"
}
```

#### DELETE /messages/:messageId

Удалить сообщение. Требует авторизации.

#### POST /messages/:messageId/read

Отметить сообщение как прочитанное. Требует авторизации.

#### GET /messages/chat/:chatId/search

Поиск по сообщениям в чате. Требует авторизации.

**Query Parameters:**
- `query` (string, required)
- `limit` (number, optional): Default 50

**Response:**
```json
{
  "messages": [/* array of matching messages */]
}
```

#### POST /messages/:messageId/forward

Переслать сообщение. Требует авторизации.

**Request Body:**
```json
{
  "chatId": "uuid"
}
```

#### GET /messages/:messageId/file

Получить URL файла сообщения. Требует авторизации.

**Response:**
```json
{
  "url": "string (presigned URL)"
}
```

## WebSocket Events

### Client -> Server

#### chat:join
```json
{ "chatId": "uuid" }
```

#### chat:leave
```json
{ "chatId": "uuid" }
```

#### message:send
```json
{
  "chatId": "uuid",
  "content": "string",
  "encryptedContent": "string",
  "type": "string",
  "replyTo": "uuid",
  "tempId": "string"
}
```

#### typing:start
```json
{ "chatId": "uuid" }
```

#### typing:stop
```json
{ "chatId": "uuid" }
```

#### message:read
```json
{
  "messageId": "uuid",
  "chatId": "uuid"
}
```

### Server -> Client

#### message:new
```json
{
  /* message object */
}
```

#### message:sent
```json
{
  "tempId": "string",
  "message": { /* message object */ }
}
```

#### message:edited
```json
{
  /* updated message object */
}
```

#### message:deleted
```json
{
  "messageId": "uuid"
}
```

#### message:read
```json
{
  "messageId": "uuid",
  "chatId": "uuid",
  "userId": "uuid"
}
```

#### typing:start
```json
{
  "chatId": "uuid",
  "userId": "uuid",
  "username": "string"
}
```

#### typing:stop
```json
{
  "chatId": "uuid",
  "userId": "uuid"
}
```

#### user:online
```json
{
  "userId": "uuid"
}
```

#### user:offline
```json
{
  "userId": "uuid",
  "lastSeen": "timestamp"
}
```

## Error Responses

Все ошибки возвращаются в формате:

```json
{
  "error": "Error message"
}
```

или

```json
{
  "errors": [
    {
      "field": "string",
      "message": "string"
    }
  ]
}
```

### HTTP Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error
