#!/usr/bin/env bash
set -euo pipefail

DOMAIN="${1:?Usage: $0 <domain> <email>}"
EMAIL="${2:?Usage: $0 <domain> <email>}"

docker-compose run --rm --entrypoint certbot nginx certonly \
  --webroot -w /var/www/certbot \
  -d "${DOMAIN}" \
  --email "${EMAIL}" \
  --agree-tos \
  --no-eff-email

echo "Certificate issued for ${DOMAIN}. Apply nginx/conf.d/prod.conf.template and reload nginx."
