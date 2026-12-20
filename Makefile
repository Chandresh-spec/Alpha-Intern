.PHONY: help up down build logs migrate seed createsuperuser test-backend test-frontend lint-backend lint-frontend backup

COMPOSE := docker-compose

help:
	@echo "Alpha Intern Management Commands"
	@echo "  make up              Start production-like local stack"
	@echo "  make watch           Start stack with Docker Compose Watch (hot reload)"
	@echo "  make dev-watch       Start dev stack with instant frontend+backend sync"
	@echo "  make down            Stop development stack"
	@echo "  make build           Build all Docker images"
	@echo "  make migrate         Run Django migrations"
	@echo "  make seed            Seed initial subjects, roadmaps, and dev data"
	@echo "  make createsuperuser Create Django superuser"
	@echo "  make test-backend    Run backend pytest suite"
	@echo "  make lint-backend    Run ruff lint and format check"
	@echo "  make lint-frontend   Run frontend lint and typecheck"
	@echo "  make logs            Follow container logs"

up:
	$(COMPOSE) up -d

watch:
	$(COMPOSE) up --watch

dev-watch:
	$(COMPOSE) -f docker-compose.yml -f docker-compose.dev.yml up --watch

down:
	$(COMPOSE) down

build:
	$(COMPOSE) build

logs:
	$(COMPOSE) logs -f

migrate:
	$(COMPOSE) run --rm backend python manage.py migrate

seed:
	$(COMPOSE) run --rm backend python manage.py seed_data

createsuperuser:
	$(COMPOSE) run --rm backend python manage.py createsuperuser

test-backend:
	$(COMPOSE) run --rm backend pytest

lint-backend:
	$(COMPOSE) run --rm backend ruff check . && $(COMPOSE) run --rm backend ruff format --check .

lint-frontend:
	$(COMPOSE) run --rm frontend npm run lint && $(COMPOSE) run --rm frontend npm run typecheck

backup:
	./scripts/backup_db.sh
