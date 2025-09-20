# Резонанс — мини‑приложение для Telegram

Статический фронтенд с иерархическим меню для распевок, видеоуроков и песен.

## Файловая структура
См. папки `data/vocalizations`, `data/video-lessons`, `data/songs` и конфиг `data/content.json`.

## Запуск локально
1. Любой статический сервер (например, VS Code Live Server) на корне папки.
2. Откройте `index.html` по HTTPS, если интегрируете с Telegram WebApp.

## Telegram WebApp
- Подключен скрипт `https://telegram.org/js/telegram-web-app.js` в `index.html`.
- Тема приложения подстраивается под Telegram.
- Кнопка «Поделиться» использует Web Share API или `shareURL` Telegram, если доступно.

## Контент
- Добавляйте медиафайлы в соответствующие директории и перечисляйте их в `data/content.json`.
- Пример структуры уже задан.

## Деплой
Разместите содержимое на домене с HTTPS (например, GitHub Pages, Vercel, Netlify). Обновите `bot-config.json.webAppUrl` и настройте кнопку меню у @BotFather.




