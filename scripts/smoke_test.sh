#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-http://localhost}"

echo "Checking liveness..."
curl -fsS "${BASE_URL}/health/live/"

echo "Checking subjects API..."
curl -fsS "${BASE_URL}/api/v1/subjects/" | grep -q "results"

echo "Checking roadmaps API..."
curl -fsS "${BASE_URL}/api/v1/roadmaps/" | grep -q "results"

echo "Checking frontend home..."
curl -fsS "${BASE_URL}/" > /dev/null

echo "Smoke tests passed!"
