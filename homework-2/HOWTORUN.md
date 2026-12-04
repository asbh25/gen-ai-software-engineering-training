# Run the support desk

## Native setup

Install Go 1.25+ from [official downloads](https://go.dev/dl/), Node 26/npm, Python 3, and a C compiler (Xcode Command Line Tools on macOS, GCC/libc development headers on Linux). The pinned SQLite Go driver uses CGO; no separate database server is needed.

```sh
# From repository root
cd homework-2
go mod download
cd frontend
npm ci
npm run check
npm run build
cd ..
mkdir -p data
TICKET_DB=data/tickets.db go run ./src/cmd/server
```

Open http://127.0.0.1:8080. The API serves the built frontend. Start it from homework-2 so frontend/dist resolves correctly. Stop with Ctrl-C.

| Variable | Default | Purpose |
| --- | --- | --- |
| ADDR | 127.0.0.1:8080 | HTTP listener |
| TICKET_DB | tickets.db | SQLite path; parent directory must exist |

Prefer data/tickets.db (ignored by Git). Reuse the path after restart to preserve tickets. The implementation session used a temporary Go toolchain, not a global installation.

## Frontend development

Keep the API on :8080, then run `npm run dev` inside homework-2/frontend and open http://127.0.0.1:5173. Vite proxies /tickets and /health to Go. This uses [React with the existing Vite build setup](https://react.dev/learn/add-react-to-an-existing-project).

## Sample imports

Use the UI import panel or, from homework-2:

```sh
curl -F 'file=@demo/sample_tickets.csv' 'http://127.0.0.1:8080/tickets/import?format=csv&auto_classify=true'
```

Use json/xml extensions and formats for the other samples. Clean-database counts: CSV 50, JSON 20, XML 30. Repeated imports create new tickets. Regenerate deterministic samples with `python3 demo/generate_samples.py`.

## Verification

Run `sh scripts/verify.sh` from homework-2. It runs Go race/coverage checks, the strict >85% gate, HTML coverage generation, go vet, frontend clean installation, type checking, build and coverage tests.

For browser tests, start the API with a separate disposable database first (port 8080 must be free):

```sh
TICKET_DB=/tmp/homework2-e2e.db go run ./src/cmd/server
# Another terminal, from homework-2/frontend:
npm run e2e
```

Playwright starts Vite and uses installed macOS Chrome by default. On another platform set CHROME_PATH to your Chrome/Chromium executable. The test creates a uniquely named ticket, imports 20 sample tickets and deletes its own lifecycle ticket; it never clears the inbox. Repeated runs accumulate samples in the disposable database. Screenshots go to docs/screenshots.

## Docker alternative

From homework-2, `docker compose up --build` builds frontend/backend and exposes http://127.0.0.1:8080; volume tickets preserves data. Stop with `docker compose down`. Verified on 2026-12-04 with Docker 29.8.1 on macOS arm64: the image builds (about 34 MB), the server runs as the non-root `support` user, the UI and API respond on :8080, the Playwright e2e suite passes against the container, and tickets survive `docker compose down` / `up`. Use `docker compose down -v` to also delete the data volume.

## Troubleshooting

- Go missing: install Go and add its bin directory to PATH.
- CGO/compiler errors: install a C compiler and leave CGO enabled.
- UI missing: build frontend, and run the API from homework-2.
- Port occupied: stop the existing process or change ADDR (and Vite's proxy if changing the API port).
- Import rejected: use multipart field file, an explicit supported format, <=1,000 records, and a total multipart body <=2 MiB.
