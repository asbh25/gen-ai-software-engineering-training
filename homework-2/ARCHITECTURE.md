# Architecture — Support Desk (Homework 2)

**Audience:** technical leads reviewing structure, trade-offs and risk.
**Scope:** the code at this commit: Go backend in `src/`, React client in `frontend/`. Request/response details are in [API_REFERENCE.md](API_REFERENCE.md). Measured numbers are in [TESTING_GUIDE.md](TESTING_GUIDE.md).

## 1. System at a glance

The system is a single Go process that serves the ticket REST API, persists tickets in an embedded SQLite file and serves the built React bundle. It needs no external service, message broker or AI provider. Classification is deterministic and rule-based.

```mermaid
flowchart LR
    subgraph Client["Browser"]
        UI["React 19 SPA<br/>features/tickets"]
    end
    subgraph Server["Go process (src/cmd/server)"]
        Mux["net/http ServeMux<br/>timeouts + static files"]
        Guard["UUID guard + nosniff<br/>(support.NewHandler)"]
        Routes["Route handlers<br/>http.go"]
        Import["Import adapters<br/>CSV / JSON / XML"]
        Model["Input normalize + validate<br/>model.go"]
        Rules["Classifier rules-v1<br/>classify.go"]
        Store["Store<br/>mutex + 1 SQL conn"]
    end
    DB[("SQLite file<br/>tickets(id, body JSON)")]
    Dist[["frontend/dist"]]

    UI -- "fetch JSON / multipart" --> Mux
    Mux -- "/tickets, /tickets/*, /health" --> Guard --> Routes
    Mux -- "/" --> Dist
    Routes --> Import --> Store
    Routes --> Store
    Store --> Model
    Store --> Rules
    Store --> DB
```

In development, Vite serves the UI and proxies `/tickets` and `/health` to `127.0.0.1:8080` (`frontend/vite.config.ts`). In built mode the Go server serves `frontend/dist` itself, so both modes use the same origin and need no CORS.

## 2. Components

### Backend (`src/`)

| Component | File | Responsibility |
| --- | --- | --- |
| Entry point | `src/cmd/server/main.go` | Reads `TICKET_DB` (default `tickets.db`) and `ADDR` (default `127.0.0.1:8080`). Opens the store, mounts the API and static files, and sets read-header/read/write/idle timeouts (5/15/30/60 s). |
| HTTP layer | `src/support/http.go` | Method+path routing (Go 1.22+ patterns). Rejects malformed ticket UUIDs with 400 before routing and sets `X-Content-Type-Options: nosniff`. Limits bodies to 2 MiB (`MaxUpload`) and maps errors to 400/404/413/415/500. |
| Domain model | `src/support/model.go` | `Input`, `Ticket`, `Classification` and `Decision` types and the enum lists. `Normalize` trims input and applies defaults; `Validate` returns per-field errors. |
| Import adapters | `src/support/import.go` | `ParseImport` converts a whole file into `[]Record`, each holding either a valid `Input` or a per-record error. `Store.Import` then creates records one at a time and builds the summary. |
| Classifier | `src/support/classify.go` | Pure function `Classify(Input) Classification`. `applyClassification` adds the result to the ticket's decision history. |
| Store | `src/support/store.go` | All persistence. One table `tickets(id TEXT PRIMARY KEY, body TEXT)` holds the whole ticket as JSON. A `sync.Mutex` plus `SetMaxOpenConns(1)` serialize every operation. |

### Frontend (`frontend/src/`)

| Layer | Path | Responsibility |
| --- | --- | --- |
| App shell | `app/App.tsx`, `components/layout/` | Composition and page chrome. Holds no API or form state. |
| Feature entry | `features/tickets/TicketsPage.tsx` | Connects feature components to the workspace hook. |
| State owner | `features/tickets/hooks/useTicketWorkspace.ts` | Loading, selection, filters, CRUD, classification, import and user feedback. Ignores responses that arrive after unmount. |
| API boundary | `features/tickets/api/ticketApi.ts` → `shared/api/http.ts` | Typed endpoint calls on top of generic fetch, JSON handling and error normalization. Components never build requests themselves. |
| Model | `features/tickets/model/` | Types, enum constants and draft ⇄ ticket conversion. |
| UI groups | `features/tickets/components/{inbox,editor,details,import,workspace}` | List/filters, form field groups, details + classification result, import + summary, header stats. Draft and upload state stay local to the editor and import panels. |

The UI follows the server contract and has no business rules of its own beyond client-side form validation. Every ticket on screen comes from the API.

## 3. Data flows

### 3.1 Bulk import

Parsing is all-or-nothing. Persistence is per record.

```mermaid
sequenceDiagram
    autonumber
    actor Agent
    participant UI as React UI
    participant H as HTTP handler
    participant P as ParseImport
    participant S as Store
    participant C as Classifier
    participant DB as SQLite

    Agent->>UI: choose file, format, auto-classify
    UI->>H: POST /tickets/import?format=csv&auto_classify=true (multipart "file")
    H->>H: format ∈ {csv,json,xml}? else 415
    H->>H: body ≤ 2 MiB? else 413
    H->>P: ParseImport(format, bytes)
    alt syntax error, DTD/entity, >1000 records
        P-->>H: error
        H-->>UI: 400 {"error": "invalid <fmt> file: …"} — nothing written
    else document parsed
        P-->>H: []Record (Input or per-record error)
        loop each record
            H->>S: Create(input)
            S->>S: Normalize + Validate
            opt auto_classify (query flag OR record flag)
                S->>C: Classify(input)
                C-->>S: category, priority, confidence, keywords
            end
            S->>DB: INSERT body JSON (incl. decisions)
        end
        H-->>UI: 200 {total, successful, failed, ids, errors[record, error, fields]}
    end
    UI-->>Agent: summary + refreshed list
```

### 3.2 Classification, manual override and re-classification

```mermaid
sequenceDiagram
    autonumber
    actor Agent
    participant H as HTTP handler
    participant S as Store
    participant C as Classifier

    Agent->>H: POST /tickets/{id}/auto-classify
    H->>S: AutoClassify(id) (mutex held)
    S->>C: Classify(subject + description)
    C-->>S: result (rules-v1)
    S->>S: append Decision{trigger: "explicit", previous_*}; manual_override = false
    H->>H: slog.Info("classification decision", id, category, priority, rule_version)
    H-->>Agent: 200 Classification

    Agent->>H: PUT /tickets/{id} with different category/priority
    H->>S: Update(id, input)
    S->>S: append Decision{trigger: "manual_override", rule_version: "manual"}; manual_override = true
    Note over S: ticket.classification keeps the last automatic result<br/>so the UI can show "auto said X, agent chose Y"
    H-->>Agent: 200 Ticket
```

## 4. Design decisions and trade-offs

| Decision | Why | Cost / risk |
| --- | --- | --- |
| **Go stdlib HTTP, no framework** | Few dependencies (only `mattn/go-sqlite3`). Method-aware routing is built into Go 1.22+. | Deviates from the stacks suggested in TASKS.md (Node/Python/Java). The user chose this, but the instructor has to accept it. |
| **SQLite, whole ticket stored as JSON** | No separate service, survives restarts, and the schema matches the assignment's JSON model one to one. Decision history is embedded, so no migrations are needed. | No indexes on category/priority/status. `List` reads and deserializes every row and filters in Go: O(n) per request. |
| **Process mutex + single connection** | No lost updates in read-modify-write (`Update`, `AutoClassify`). Avoids SQLite `database is locked` errors under concurrent requests. | All operations run one at a time, reads included. A second process writing to the same file would not be protected. |
| **Parse whole file, then commit per record** | Malformed files fail fast with no partial writes. Good records in a mixed file still import, and the summary lists every bad record by index. | No transaction around an import: if one record fails on storage, the earlier records stay. Re-importing the same file creates duplicate tickets. |
| **Strict decoding** | JSON rejects unknown fields and trailing data. CSV rejects unknown or duplicate columns. Typos are caught instead of silently dropped. | XML ignores unknown elements, so the three formats are not equally strict. |
| **PUT replaces the whole input** | One simple rule: the client sends the full editable state. ID, timestamps and history stay under server control. | Omitted optional fields fall back to defaults, so clients must send the full object. |
| **Deterministic rules classifier** | Explainable (keywords + reasoning), testable and free. No customer data leaves the process. | Fixed category order (account → billing → bug_report → technical → feature → other). Confidence is a constant (0.8 matched / 0.3 other), not a calibrated probability. |
| **Manual override is sticky** | Editing text does not silently undo an agent's decision. Only an explicit auto-classify replaces it. | Category can go stale after a large text edit until someone re-runs classification. |
| **`resolved_at` derived from status** | Set on entering `resolved`/`closed`, cleared on reopen. Never set by the client. | Reopen loses the original resolution time. History only shows classification decisions, not status changes. |

## 5. Security considerations

- **Exposure:** listens on loopback by default. Docker publishes only `127.0.0.1:8080`. There is **no authentication, authorization or TLS**: this is a local tool, not a deployable multi-tenant service.
- **Input limits:** 2 MiB body cap via `MaxBytesReader` (413), at most 1,000 records per import. Server timeouts protect against slow-client attacks.
- **Injection:** all SQL is parameterized. Ticket IDs must match a v4 UUID regex before routing.
- **XML:** any `<!DOCTYPE`/`<!ENTITY` is rejected, which blocks XXE and entity-expansion attacks. Trailing data after the root element is rejected.
- **Output:** JSON responses carry `nosniff`. React escapes rendered text, so imported content cannot inject markup.
- **Logging:** classification logs record ID, category, priority and rule version, but never customer text or email. Storage errors are logged server-side and returned to clients as a generic 500.
- **Data at rest:** customer PII and decision history sit in a plaintext SQLite file. Deleting a ticket also deletes its history, so this is not a tamper-proof audit log. Production use would need access control, encryption at rest, retention rules and backups.
- **Container:** runs as a non-root `support` user. Data lives on a named volume.

## 6. Performance considerations

- Every request runs through one mutex, so throughput is limited by sequential SQLite writes. Tests cover 24 concurrent real HTTP creates for correctness, not for throughput.
- Filtering costs O(total tickets) per call. Acceptable for the homework's data sizes (hundreds of tickets). Beyond that, the fix is to move `category/priority/status` into indexed columns and keep the JSON body.
- An import holds the whole file (≤ 2 MiB) in memory and creates records one by one, each taking the lock.
- `Classify` compiles a regex for each keyword on every call. Precompiling them is a cheap optimization not needed yet.
- Benchmark baselines (create, read, filtered list, CSV/JSON/XML parse) are in TESTING_GUIDE.md. No SLA or regression budget has been agreed.

## 7. Known limitations and evolution path

1. Add auth plus per-agent identity before any shared deployment. `assigned_to` is currently free text.
2. Indexed columns for filters, and pagination on `GET /tickets`.
3. Wrap each import in a transaction or make it idempotent (dedupe key) if partial imports or duplicates become a problem.
4. Separate audit log (status changes, deletes) if compliance needs it.
5. Swap or extend the classifier behind `Classify(Input) Classification`. The decision record already stores `rule_version`, so model-based classifiers can coexist with rules.
