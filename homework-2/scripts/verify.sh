#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
go test -race -coverpkg=./... -covermode=atomic -coverprofile=docs/coverage.out ./...
python3 scripts/check-coverage.py docs/coverage.out
go tool cover -html=docs/coverage.out -o docs/backend-coverage.html
go vet ./...
cd frontend
npm ci
npm run check
npm run build
npm test
cd ..
python3 scripts/coverage-evidence.py
