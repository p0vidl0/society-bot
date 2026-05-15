# society-bot

Универсальный Telegram-бот для приёма заявок. Сценарии и тексты задаются YAML-файлом — один образ можно использовать для разных проектов.

В репозитории по умолчанию — конфиг для [календаря велогонок Омска](https://github.com/) (`config/scenarios.yaml`): новые гонки, исправления, ссылки на результаты, замечания.

## Быстрый старт

1. Создайте бота у [@BotFather](https://t.me/BotFather), скопируйте токен.
2. Узнайте `ADMIN_CHAT_ID` (напишите боту `/start`, посмотрите `chat.id` в логах или через [@userinfobot](https://t.me/userinfobot)).
3. Скопируйте `.env.example` → `.env` и заполните переменные.
4. Установите зависимости и запустите:

```bash
pnpm install
pnpm dev
```

## Переменные окружения

| Переменная | Описание |
|------------|----------|
| `BOT_TOKEN` | Токен Telegram-бота |
| `ADMIN_CHAT_ID` | Чат, куда приходят заявки |
| `ADMIN_USER_IDS` | ID через запятую — тестовые заявки админов не дублируются в **групповой** `ADMIN_CHAT_ID` (в личный чат админа приходят всегда) |
| `SUBMISSIONS_PER_HOUR` | Лимит заявок с одного пользователя (по умолчанию 5) |
| `TZ` | Часовой пояс в сообщениях админу |
| `SCENARIOS_CONFIG_PATH` | Путь к YAML (по умолчанию `./config/scenarios.yaml`) |

## Формат `config/scenarios.yaml`

```yaml
bot:
  welcome: |
    Текст при /start
  welcomeLink: https://example.com   # опционально
  successMessage: Заявка отправлена.
  cancelMessage: Отменено.
  previewIntro: Проверьте данные.

scenarios:
  - id: my_scenario
    title: Заголовок
    menuLabel: "Кнопка в меню"
    adminTitle: "Заявка: …"
    fields:
      - key: field1
        label: Подпись в админке
        prompt: Вопрос пользователю
        type: text          # text | url | choice
        required: true
        maxLength: 500        # опционально, по умолчанию 2000
      - key: choice1
        label: Вариант
        prompt: Выберите
        type: choice
        required: true
        options:
          - value: a
            label: Вариант A
```

При старте конфиг валидируется (Zod). Ошибки выводятся в консоль, процесс завершается с кодом 1.

## Команды и меню

- **Кнопки внизу чата** — типы заявок из `scenarios.yaml` (постоянная клавиатура)
- **Меню команд** (иконка ≡ у поля ввода): `/start`, `/menu`, `/cancel`
- `/start` и `/menu` — главное меню
- `/cancel` — отмена текущего диалога

## Docker

```bash
docker build -t society-bot:local .
docker run --rm --env-file .env -v "$(pwd)/config:/app/config:ro" society-bot:local
```

## Деплой на VPS

При push в `master` workflow `.github/workflows/deploy-vps.yml` собирает образ в GHCR и обновляет стек по SSH (как у omsk-bike).

**Secrets** (Settings → Secrets and variables → Actions → Secrets):

- `SSH_KEY`, `BOT_TOKEN`

**Variables** (Settings → Secrets and variables → Actions → Variables):

- `SSH_HOST`, `SSH_USER`, `SSH_PATH`, `ADMIN_CHAT_ID`
- опционально: `ADMIN_USER_IDS`, `SUBMISSIONS_PER_HOUR`, `TZ`, `SSH_KNOWN_HOSTS`

На сервере в `SSH_PATH`: `docker-compose.yaml`, `.env`, каталог `config/`.

## Скрипты

| Команда | Действие |
|---------|----------|
| `pnpm dev` | Разработка (tsx watch) |
| `pnpm build` | Сборка в `dist/` |
| `pnpm start` | Запуск production |
| `pnpm typecheck` | Проверка типов |
