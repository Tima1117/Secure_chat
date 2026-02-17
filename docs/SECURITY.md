# Безопасность SecureChat

## Обзор безопасности

SecureChat реализует множество уровней безопасности для защиты данных пользователей и обеспечения конфиденциальности общения.

## End-to-End шифрование (E2EE)

### Реализация

**Алгоритм:** RSA-OAEP с 2048-битными ключами

**Процесс:**

1. **Генерация ключей**
   - При регистрации генерируется пара ключей RSA-2048
   - Публичный ключ отправляется на сервер
   - Приватный ключ хранится локально (localStorage в браузере)

2. **Шифрование сообщений**
   ```javascript
   // Получение публичного ключа получателя
   const recipientPublicKey = await getPublicKey(recipientId);
   
   // Шифрование сообщения
   const encryptedMessage = await crypto.subtle.encrypt(
     { name: 'RSA-OAEP' },
     recipientPublicKey,
     messageData
   );
   ```

3. **Расшифровка сообщений**
   ```javascript
   // Использование приватного ключа
   const decryptedMessage = await crypto.subtle.decrypt(
     { name: 'RSA-OAEP' },
     privateKey,
     encryptedData
   );
   ```

### Групповые чаты

Для групповых чатов используется гибридное шифрование:

1. Генерируется симметричный ключ AES-256
2. Ключ AES шифруется публичными ключами всех участников
3. Сообщения шифруются симметричным ключом (быстрее)
4. Зашифрованные копии ключа отправляются каждому участнику

### Ограничения E2EE

⚠️ **Важно понимать:**

- Сервер не может расшифровать сообщения
- Потеря приватного ключа = потеря доступа к сообщениям
- Очистка данных браузера удаляет приватный ключ
- Резервное копирование ключей - ответственность пользователя

## Аутентификация

### JWT токены

**Access Token:**
- Срок жизни: 7 дней (настраивается)
- Используется для авторизации запросов
- Хранится в localStorage

**Refresh Token:**
- Срок жизни: 30 дней (настраивается)
- Используется для обновления access token
- Хранится в базе данных
- Одноразовый (удаляется после использования)

### Хеширование паролей

**Алгоритм:** bcrypt

```javascript
// Хеширование при регистрации
const hash = await bcrypt.hash(password, 12); // 12 раундов

// Проверка при входе
const isValid = await bcrypt.compare(password, hash);
```

**Настройки:**
- Минимум 12 раундов bcrypt (настраивается)
- Соль генерируется автоматически
- Пароль минимум 8 символов

## Защита от атак

### Rate Limiting

**Настройки по умолчанию:**
- 100 запросов за 15 минут с одного IP
- Настраивается через environment variables

```javascript
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 100, // максимум запросов
});
```

### CORS

Ограничение доступа к API только с разрешенных доменов:

```javascript
cors({
  origin: process.env.CORS_ORIGIN,
  credentials: true,
});
```

### Helmet

Защита HTTP заголовков:

```javascript
app.use(helmet());
```

Устанавливает безопасные заголовки:
- X-Content-Type-Options
- X-Frame-Options
- X-XSS-Protection
- Strict-Transport-Security

### SQL Injection

**Защита:** Параметризованные запросы

```javascript
// ✅ Безопасно
await pool.query('SELECT * FROM users WHERE id = $1', [userId]);

// ❌ Небезопасно (не используется)
await pool.query(`SELECT * FROM users WHERE id = ${userId}`);
```

### XSS (Cross-Site Scripting)

**Защита:**
1. React автоматически экранирует вывод
2. Валидация всех входных данных
3. Content Security Policy (CSP)

### CSRF (Cross-Site Request Forgery)

**Защита:**
1. JWT токены в заголовках (не в cookies)
2. SameSite cookie атрибут
3. Проверка Origin заголовка

## Валидация данных

### Backend валидация (Joi)

```javascript
const schema = Joi.object({
  username: Joi.string().alphanum().min(3).max(50).required(),
  email: Joi.string().email().optional(),
  password: Joi.string().min(8).required(),
});
```

### Frontend валидация

Дублирование валидации на клиенте для UX.

## Безопасность файлов

### Ограничения

**Размер файла:**
- Максимум 50MB (настраивается)

**Типы файлов:**
- Whitelist разрешенных MIME типов
- Проверка расширения файла
- Проверка magic bytes

```javascript
const allowedTypes = [
  'image/jpeg',
  'image/png',
  'video/mp4',
  'application/pdf',
  // ...
];
```

### Хранение

**MinIO/S3:**
- Файлы хранятся отдельно от базы данных
- Presigned URLs с ограниченным временем жизни
- Приватные bucket'ы

## Безопасность WebSocket

### Аутентификация

```javascript
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  const decoded = verifyToken(token);
  
  if (!decoded) {
    return next(new Error('Authentication error'));
  }
  
  socket.userId = decoded.userId;
  next();
});
```

### Авторизация

Проверка прав доступа перед каждым действием:

```javascript
socket.on('message:send', async (data) => {
  // Проверка, что пользователь - участник чата
  const isMember = await Chat.isMember(data.chatId, socket.userId);
  
  if (!isMember) {
    return socket.emit('error', { message: 'Access denied' });
  }
  
  // Обработка сообщения
});
```

## Безопасность базы данных

### Подключение

```javascript
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? {
    rejectUnauthorized: false
  } : false,
});
```

### Права доступа

Минимальные необходимые права для пользователя БД:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO securechat;
```

### Резервное копирование

Регулярные backup'ы базы данных:

```bash
pg_dump -U securechat securechat | gzip > backup_$(date +%Y%m%d).sql.gz
```

## Безопасность в продакшене

### HTTPS

**Обязательно для продакшена:**

```nginx
server {
    listen 443 ssl http2;
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    # Современные SSL настройки
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;
}
```

### Environment Variables

**Никогда не коммитьте:**
- `.env` файлы
- Приватные ключи
- Пароли
- API ключи

**Используйте:**
- `.env.example` с примерами
- Secrets management (Vault, AWS Secrets Manager)

### Логирование

**Логируйте:**
- Попытки входа (успешные и неудачные)
- Изменения критичных данных
- Ошибки безопасности

**Не логируйте:**
- Пароли
- Токены
- Приватные ключи
- Личные данные (GDPR)

```javascript
// ✅ Хорошо
logger.info('User login attempt', { userId, success: true });

// ❌ Плохо
logger.info('User login', { password: 'secret123' });
```

## Мониторинг безопасности

### Метрики

Отслеживайте:
- Количество неудачных попыток входа
- Необычную активность (много запросов)
- Ошибки аутентификации
- Попытки SQL injection

### Алерты

Настройте уведомления для:
- Множественных неудачных входов
- Подозрительной активности
- Критичных ошибок безопасности

## Соответствие законодательству

### GDPR (для ЕС)

**Права пользователей:**
- Право на доступ к данным
- Право на удаление данных
- Право на экспорт данных
- Право на исправление данных

**Реализация:**
```javascript
// Экспорт данных пользователя
router.get('/export', async (req, res) => {
  const userData = await User.exportData(req.user.userId);
  res.json(userData);
});

// Удаление аккаунта
router.delete('/account', async (req, res) => {
  await User.delete(req.user.userId);
  res.json({ message: 'Account deleted' });
});
```

### Закон Яровой (для России)

⚠️ **Важно для развертывания в России:**

Требования:
- Хранение метаданных 3 года
- Хранение сообщений 6 месяцев
- Возможность предоставления данных ФСБ

**Примечание:** E2E шифрование может конфликтовать с этими требованиями.

## Рекомендации по безопасности

### Для разработчиков

1. **Регулярно обновляйте зависимости**
   ```bash
   npm audit
   npm audit fix
   ```

2. **Используйте линтеры безопасности**
   ```bash
   npm install --save-dev eslint-plugin-security
   ```

3. **Проводите code review**
   - Проверка безопасности в каждом PR
   - Использование статического анализа

4. **Тестируйте безопасность**
   - Penetration testing
   - Security audits
   - Automated security scanning

### Для пользователей

1. **Используйте сильные пароли**
   - Минимум 12 символов
   - Комбинация букв, цифр, символов
   - Уникальный для каждого сервиса

2. **Включите двухфакторную аутентификацию** (если доступна)

3. **Регулярно меняйте пароли**

4. **Не делитесь учетными данными**

5. **Будьте осторожны с фишингом**

### Для администраторов

1. **Регулярные обновления системы**
   ```bash
   sudo apt update && sudo apt upgrade
   ```

2. **Настройте firewall**
   ```bash
   sudo ufw enable
   sudo ufw allow 22/tcp
   sudo ufw allow 80/tcp
   sudo ufw allow 443/tcp
   ```

3. **Используйте fail2ban**
   ```bash
   sudo apt install fail2ban
   ```

4. **Мониторинг логов**
   ```bash
   sudo tail -f /var/log/auth.log
   ```

5. **Регулярные backup'ы**

6. **Тестирование восстановления**

## Отчет об уязвимостях

Если вы обнаружили уязвимость:

1. **Не публикуйте публично**
2. Отправьте детали на security@yourdomain.com
3. Дайте время на исправление (responsible disclosure)
4. Получите благодарность в Hall of Fame

## Аудит безопасности

Рекомендуется проводить регулярные аудиты:

- **Внутренний аудит:** Ежеквартально
- **Внешний аудит:** Ежегодно
- **Penetration testing:** По необходимости

## Ресурсы

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [React Security](https://reactjs.org/docs/dom-elements.html#dangerouslysetinnerhtml)
- [PostgreSQL Security](https://www.postgresql.org/docs/current/security.html)

---

**Безопасность - это процесс, а не продукт. Постоянно совершенствуйте защиту!**
