#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: $0 <backup-file.sql.gz|backup-file.sql.gz.enc>"
  exit 1
fi

INPUT_FILE="$1"
TMP_FILE="/tmp/alpha_restore_$$.sql.gz"
trap 'rm -f "${TMP_FILE}"' EXIT

if [[ "${INPUT_FILE}" == *.enc ]]; then
  : "${BACKUP_ENCRYPTION_PASSPHRASE:?Set BACKUP_ENCRYPTION_PASSPHRASE to decrypt backup}"
  openssl enc -d -aes-256-cbc -pbkdf2 \
    -in "${INPUT_FILE}" \
    -out "${TMP_FILE}" \
    -pass env:BACKUP_ENCRYPTION_PASSPHRASE
else
  cp "${INPUT_FILE}" "${TMP_FILE}"
fi

gunzip -c "${TMP_FILE}" | docker-compose exec -T postgres psql \
  -U "${POSTGRES_USER:-alpha_intern_user}" \
  -d "${POSTGRES_DB:-alpha_intern}"

echo "Database restore completed from ${INPUT_FILE}."
