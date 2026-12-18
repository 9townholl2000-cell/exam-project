# exam-project

Учебное приложение «Библиотека»: регистрация и вход через Firebase Authentication, роли пользователей в Cloud Firestore и панель администратора для работы с коллекцией книг. Фронтенд собирается Vite с Tailwind CSS, готовые файлы раздаёт сервер на Express.

## Запуск

Нужен Node.js 22 или новее и проект Firebase с включёнными Authentication (вход по email и паролю) и Cloud Firestore.

```
npm install
cp .env.example .env
npm run build
npm start
```

В `.env` вставьте ключи веб-приложения из настроек проекта Firebase. Приложение откроется на http://localhost:3000. Для разработки есть `npm run dev`.

Через Docker ключи передаются при сборке:

```
docker build -t exam-project --build-arg VITE_FIREBASE_API_KEY=... (остальные VITE_FIREBASE_*) .
docker run -p 3000:3000 exam-project
```

## Структура

- `src/` — страницы `index.html` (вход), `register.html`, `admin.html`, стили в `css/input.css`, скрипты в `js/`
- `src/js/firebase-config.js` — подключение к Firebase
- `src/js/auth.js` — регистрация, вход, проверка роли и выход
- `src/js/books.js` — добавление, правка и удаление книг
- `server.js` — Express-сервер для папки `public/`
- `vite.config.mjs` — сборка из `src/` в `public/`

## Правила Firestore

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() {
      return request.auth != null;
    }
    function isAdmin() {
      return isSignedIn()
        && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    match /users/{userId} {
      allow read: if isSignedIn() && (request.auth.uid == userId || isAdmin());
      allow create: if isSignedIn()
        && request.auth.uid == userId
        && request.resource.data.role == 'user';
      allow update: if isAdmin()
        || (isSignedIn()
          && request.auth.uid == userId
          && request.resource.data.role == resource.data.role);
      allow delete: if isAdmin();
    }
    match /books/{bookId} {
      allow read, write: if isAdmin();
    }
  }
}
```

## Проверка

Зарегистрируйте пользователя: он появится в Authentication, а в коллекции `users` создастся документ с `role: "user"`. При входе с этой ролью будет сообщение «Нет доступа». Если поменять `role` на `admin` в документе `users/{uid}`, после входа откроется панель управления книгами.
