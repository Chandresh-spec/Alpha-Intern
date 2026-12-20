# Deployment Guide (Docker Compose, Linux VPS & AWS EC2)

## Local Development Startup

```bash
cp .env.example .env
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
docker-compose run --rm backend python manage.py migrate
docker-compose run --rm backend python manage.py createsuperuser
docker-compose run --rm backend python manage.py seed_data
```

## Production Deployment (Linux VPS / AWS EC2)

1. **Provision Host:** Ubuntu 24.04 LTS, install Docker & Docker Compose, configure security groups/UFW to allow only ports `22`, `80`, and `443`.
2. **Configure Environment:** Create `.env` from `.env.example` with strong, unique random secrets (`DJANGO_SECRET_KEY`, `JWT_SIGNING_KEY`, `OTP_HMAC_SECRET`, `POSTGRES_PASSWORD`). Set:
   - `DJANGO_SETTINGS_MODULE=config.settings.production`
   - `DJANGO_DEBUG=False`
   - `AUTH_COOKIE_SECURE=True`
   - `DUMMY_PAYMENTS_ENABLED=False`
   - `ENABLE_API_DOCS=False`
3. **Issue Let's Encrypt TLS Certificates:**
   ```bash
   ./scripts/init_letsencrypt.sh yourdomain.com admin@yourdomain.com
   ```
   Copy `nginx/conf.d/prod.conf.template` to `nginx/conf.d/default.conf`, replace `DOMAIN_NAME`, and reload Nginx. Configure a cron timer for `certbot renew --webroot -w /var/www/certbot` + `docker-compose exec nginx nginx -s reload`.
4. **Controlled Migrations & Rollout:**
   ```bash
   docker-compose -f docker-compose.yml -f docker-compose.prod.yml build
   docker-compose -f docker-compose.yml -f docker-compose.prod.yml run --rm backend python manage.py migrate --noinput
   docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
   ./scripts/smoke_test.sh https://yourdomain.com
   ```
5. **Rollback Procedure:**
   - Re-deploy the previous immutable container tag (`IMAGE_TAG=<previous_sha>`).
   - If a migration introduced breaking schema changes, restore the pre-deploy database backup using `./scripts/restore_db.sh`.
