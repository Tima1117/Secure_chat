# SecureChat Mobile

Мобильное приложение SecureChat для iOS и Android.

## Требования

- Node.js 18+
- React Native CLI
- Xcode (для iOS)
- Android Studio (для Android)

## Установка

```bash
npm install

# iOS
cd ios && pod install && cd ..

# Android - убедитесь что Android SDK установлен
```

## Запуск

### iOS
```bash
npm run ios
```

### Android
```bash
npm run android
```

## Особенности

- ✅ Кроссплатформенное приложение (iOS + Android)
- ✅ Все функции веб-версии
- ✅ Push-уведомления
- ✅ Оптимизация для мобильных устройств
- ✅ Темная тема
- ✅ E2E шифрование

## Структура проекта

```
mobile/
├── src/
│   ├── screens/       # Экраны приложения
│   ├── components/    # Переиспользуемые компоненты
│   ├── navigation/    # Навигация
│   ├── services/      # API и Socket.io
│   ├── store/         # Zustand store
│   ├── utils/         # Утилиты
│   └── types/         # TypeScript типы
├── android/           # Android нативный код
├── ios/               # iOS нативный код
└── index.js           # Точка входа
```

## Сборка для продакшена

### Android APK
```bash
cd android
./gradlew assembleRelease
```

### iOS
Используйте Xcode для создания архива и загрузки в App Store.
