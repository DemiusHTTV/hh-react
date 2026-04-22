# Reviewer Finder (React + Redux)

Одностраничное приложение для выбора ревьюера в GitHub репозитории.

## Запуск

1. Установить зависимости:
   - `npm i`
2. Запустить dev-сервер:
   - `npm run dev`

На первом шаге реализованы настройки (Settings) и сохранение в `localStorage`.

## Token

Можно указать GitHub Personal Access Token в настройках (поле `token`) — это повышает лимит запросов к GitHub API с 60 до 5000 запросов/час.
