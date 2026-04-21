# Render Proxy Server

HTTP/HTTPS прокси-сервер для развёртывания на Render.com

## Локальная разработка

```bash
npm install
npm start
```

## Деплой на Render.com

### 1. GitHub
- Создай репозиторий на GitHub
- Загрузи эти файлы:
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/USERNAME/REPO_NAME.git
git push -u origin main
```

### 2. Render.com
- Зайди на https://render.com и авторизуйся через GitHub
- New → Web Service → Build and deploy from Git repo
- Выбери свой репозиторий
- Настройки:
  - **Name:** любое имя (например, `my-proxy`)
  - **Region:** Frankfurt (Европа)
  - **Runtime:** Node
  - **Build Command:** `npm install`
  - **Start Command:** `npm start`
  - **Instance Type:** Free

### 3. Переменные окружения (опционально)
В Dashboard → Settings → Environment Variables:
- `PROXY_USER` — логин (по умолчанию: `user`)
- `PROXY_PASS` — пароль (по умолчанию: `password`)

### 4. Использование прокси
```
http://user:password@your-app.onrender.com:80
https://user:password@your-app.onrender.com:443
```

## Предотвращение сна (cron-job)

Бесплатный тариф Render засыпает через 15 минут простоя.

1. Зарегистрируйся на https://cron-job.org
2. Create Cronjob → URL: `https://your-app.onrender.com/ping`
3. Schedule: Every 10 minutes
4. Save

Прокси будет получать пинг каждые 10 минут и никогда не уснёт.

## Тестирование

```bash
# HTTP
curl -x http://user:password@localhost:3000 http://httpbin.org/ip

# HTTPS
curl -x http://user:password@localhost:3000 https://httpbin.org/ip
```
