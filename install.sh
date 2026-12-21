#!/bin/bash
set -e

echo "=== 1. Обновление системы и установка зависимостей ==="
sudo apt-get update -y
sudo apt-get install -y curl git python3 python3-pip python3-venv postgresql postgresql-contrib nodejs npm

echo "=== 2. Настройка базы данных PostgreSQL ==="
sudo systemctl start postgresql
sudo systemctl enable postgresql
sudo -u postgres psql -c "CREATE USER eco_user WITH PASSWORD 'eco_pass';" || true
sudo -u postgres psql -c "CREATE DATABASE eco_db OWNER eco_user;" || true

echo "=== 3. Клонирование проекта ==="
REPO_URL="https://github.com/predprof2045/eco-volunteer-platform.git"
APP_DIR="/opt/eco-volunteer-platform"

sudo rm -rf $APP_DIR
sudo git clone $REPO_URL $APP_DIR
cd $APP_DIR

echo "=== 4. Установка ИИ-агента opencode ==="
sudo npm install -g @opencode/cli

echo "=== 5. Генерация модулей с помощью opencode ==="
MODEL="opencode/deepseek-v4.1-flash-free"
PROMPT="Изучи правила в .opencode/skills/eco-rules/SKILL.md и существующий код. Выполни задачи:
1. Создай модуль уведомлений волонтёров в backend/notifications.py.
2. Напиши unit-тесты на pytest в backend/test_app.py для проверки умного подбора и конфликтов расписания.
3. Создай адаптивные страницы frontend/src/pages/ProjectsList.jsx и frontend/src/pages/ProjectDetail.jsx."

opencode run --model "$MODEL" "$PROMPT" || true

echo "=== 6. Настройка и запуск Backend ==="
cd $APP_DIR/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
pip install "psycopg[binary]" "bcrypt==4.0.1"
export DATABASE_URL="postgresql+psycopg://eco_user:eco_pass@localhost/eco_db"
pytest || true
nohup uvicorn main:app --host 0.0.0.0 --port 8000 > /var/log/eco_backend.log 2>&1 &

echo "=== 7. Сборка и запуск Frontend ==="
cd $APP_DIR/frontend
npm install
npm run build
sudo npm install -g serve
nohup serve -s dist -l 5173 > /var/log/eco_frontend.log 2>&1 &

echo "=== Установка завершена! Сайт доступен на порту 5173 ==="
