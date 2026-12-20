# Backup & Recovery

Docker named volumes protect against container replacement, **not** host disk failure, accidental deletion, or bad migrations. Off-server encrypted backups are mandatory for production.

## Automated PostgreSQL Backups

- Run `./scripts/backup_db.sh` on a daily cron schedule (`02:00 UTC`).
- Backups use `pg_dump` compressed with `gzip` and optionally encrypted with AES-256-CBC (`BACKUP_ENCRYPTION_PASSPHRASE`).
- Ship encrypted archives to off-server object storage (e.g., AWS S3 with server-side encryption and lifecycle retention).
- Local retention cleans archives older than `BACKUP_RETENTION_DAYS` (default 14 days).

## Database Restore & Verification

```bash
./scripts/restore_db.sh ./backups/alpha_intern_20261218T020000Z.sql.gz.enc
```

- Test restoration regularly against an isolated staging database to validate archive integrity.
- **Redis Persistence:** `redis_security` and `redis_broker` run with `--appendonly yes` and `noeviction`. `redis_cache` is ephemeral and rebuilds automatically from PostgreSQL.
- **RPO / RTO:** Recovery Point Objective and Recovery Time Objective are deployment-specific decisions governed by backup frequency (e.g., 24h daily dump vs WAL archiving / RDS PITR) and restore verification SLAs.
