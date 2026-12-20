#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-14}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
FILENAME="alpha_intern_${TIMESTAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"

docker-compose exec -T postgres pg_dump \
  -U "${POSTGRES_USER:-alpha_intern_user}" \
  -d "${POSTGRES_DB:-alpha_intern}" \
  --no-owner --no-acl | gzip > "${BACKUP_DIR}/${FILENAME}"

if [ -n "${BACKUP_ENCRYPTION_PASSPHRASE:-}" ]; then
  openssl enc -aes-256-cbc -pbkdf2 -salt \
    -in "${BACKUP_DIR}/${FILENAME}" \
    -out "${BACKUP_DIR}/${FILENAME}.enc" \
    -pass env:BACKUP_ENCRYPTION_PASSPHRASE
  rm -f "${BACKUP_DIR}/${FILENAME}"
  echo "Encrypted backup created: ${BACKUP_DIR}/${FILENAME}.enc"
else
  echo "Backup created: ${BACKUP_DIR}/${FILENAME}"
fi

find "${BACKUP_DIR}" -type f -mtime +"${RETENTION_DAYS}" -delete
