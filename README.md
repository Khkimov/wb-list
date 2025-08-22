# WB Tariffs Service

Автоматическое получение тарифов Wildberries и обновление Google Sheets каждые 2 часа.

## Быстрый запуск

### 1. Настройка Google Cloud

1. Создай проект в [Google Cloud Console](https://console.cloud.google.com/)
2. Включи **Google Sheets API** (APIs & Services → Library)
3. Создай **Service Account** (IAM & Admin → Service Accounts)
4. Скачай JSON ключ и замени содержимое `config/google-credentials.json`

### 2. Настройка Google Таблицы

1. Создай [Google Таблицу](https://sheets.google.com)
2. Создай лист с названием `stocks_coefs`
3. Поделись таблицей с email из `client_email` (JSON файл) с правами "Редактор"
4. Скопируй ID таблицы из URL

### 3. Настройка переменных

Создай файл `.env` из примера:
```bash
cp config.example.env .env
```

Отредактируй `.env`:
```env
WB_API_TOKEN=твой_wb_токен
GOOGLE_SHEET_IDS=id_твоей_таблицы
DB_HOST=postgres
```

### 4. Запуск

```bash
docker-compose up --build
```

## Результат

- **Каждый час**: получение тарифов WB
- **Каждые 2 часа**: обновление Google Таблицы
- **Данные**: 67 складов WB, отсортированы по коэффициенту

## Проверка

```bash
# Логи
docker-compose logs wb-app

# Остановка
docker-compose down
```

Таблица автоматически заполнится данными с колонками: Склад, Регион, Коэффициент, Базовая доставка, Доставка за литр, Базовое хранение, Хранение за литр.