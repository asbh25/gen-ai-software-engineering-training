# Architecture and decisions

## Components and flow

Go's standard HTTP mux routes to a shared ticket model, import adapters and a SQLite store. The React/TypeScript client is served as static assets in built mode; Vite proxies API requests during development. SQLite stores each ticket as JSON keyed by UUID, including classification history. A process mutex serializes database operations, and a single SQL connection avoids writer contention within the process.

The frontend is organized around the tickets feature:

- `app/App.tsx` composes the shared layout and tickets page; it owns no API or form state.
- `components/layout` owns the sidebar, page shell, footer and layout CSS.
- `features/tickets/TicketsPage.tsx` connects the feature's components to `hooks/useTicketWorkspace.ts`, which coordinates loading, selection, filters, CRUD, classification, imports and operation feedback. Its initial effect ignores responses after cleanup, including StrictMode's development remount.
- `features/tickets/api/ticketApi.ts` owns typed endpoint calls; `shared/api/http.ts` owns generic HTTP serialization and error handling. UI components do not construct API requests.
- `features/tickets/model` owns ticket types, constants and draft conversion.
- `features/tickets/components` separates inbox/list/card/filters, editor/form/field groups, persisted details/classification, import/summary and workspace header/statistics.
- Form drafts and tag input text stay inside the editor; file, format and checkbox state stay inside the import panel. New-ticket sessions reset drafts, and cancelling an edit discards unsaved values.
- Global element styles, shared layout CSS and ticket-feature CSS have separate owners. Behavior tests live beside the app, model and HTTP modules they exercise.

```mermaid
flowchart TB
    Browser[React browser UI] --> HTTP[Go HTTP handlers]
    HTTP --> Parser[CSV / JSON / XML parsers]
    Parser --> Validation[Normalized input + validation]
    HTTP --> Validation
    Validation --> Store[Ticket store]
    Store --> Rules[rules-v1 classifier]
    Store --> DB[(SQLite JSON records)]
```

```mermaid
sequenceDiagram
    participant Agent
    participant API
    participant Parser
    participant Store
    participant DB as SQLite
    Agent->>API: Multipart import + format + flag
    API->>Parser: Parse entire bounded file
    alt Syntax invalid
        Parser-->>API: Error
        API-->>Agent: 400; no writes
    else Syntax valid
        loop Every record
            API->>Store: Normalize, validate, create
            opt Classification enabled
                Store->>Store: Rules + confidence + decision
            end
            Store->>DB: Persist valid ticket + history
        end
        API-->>Agent: Totals, IDs, indexed errors
    end
```

## Contract choices

Go + React is user-confirmed. SQLite needs no service and survives restart. JSON storage keeps the homework schema readable and history changes simple, at the cost of unindexed filtering: lists scan/deserialize all tickets. This is a small local application, not a large support platform. Multiple API processes would require transactional read-modify-write protection beyond the process mutex.

PUT is replacement of editable input, with server-owned identity/time/history retained. Omitted optional fields reset to defaults. Category/priority edits append a manual override decision. Subsequent edits preserve that flag; explicit auto-classify intentionally replaces it. The last automatic classification remains visible separately from current manual values. Text edits do not silently reclassify. resolved_at is set on entering resolved/closed and cleared on reopening.

Imports accept <=1,000 records and a total body <=2 MiB. The entire syntax is parsed before writes. Well-formed records are then independently committed, so field/storage failures do not roll back earlier successes. Duplicate imports create new tickets. CSV uses JSON-encoded tag arrays and dotted metadata columns; JSON uses arrays; XML uses tickets/ticket nesting. Unknown XML elements are ignored, unlike unknown JSON fields/CSV headers.

## Classification

Rules match case-insensitive word/phrase boundaries over subject + description. Fixed category precedence is account_access, billing_question, bug_report (reproduction evidence), technical_issue, feature_request, other. This makes reproduction evidence outrank generic crashes but keeps account/billing context first. Priority precedence: urgent > high > low > default medium. All matching keywords are collected, including lower-precedence matches.

Urgent: can't access, critical, production down, security. High: important, blocking, asap. Low: minor, cosmetic, suggestion. All category keywords are listed in src/support/classify.go.

Confidence is 0.8 for a matched category, 0.3 for other; it is a heuristic score, not calibrated probability. Each automatic result includes reasoning, keywords and rules-v1. Creation and explicit runs append persisted decisions; manual category/priority changes append override decisions with before/after values. Explicit endpoint decisions also emit structured logs without customer text. Deleting a ticket also deletes its embedded history; this is not an immutable audit archive.

## Security and performance

Default listener is loopback. No auth, role control, TLS termination, or production deployment is included. No external AI API receives customer information. SQL uses parameters, uploads are bounded, JSON rejects trailing/unknown data, XML DTD/entities are rejected, and HTTP timeouts limit hanging connections. Standard UI rendering escapes imported content. Customer and audit data are local plaintext SQLite; production would need access control, retention rules, encrypted storage and backups.

Serial writes favor correctness over throughput. Listing is O(n), imports materialize the bounded file in memory, and classification currently compiles small regexes per call. Benchmarks and limits are documented in TESTING_GUIDE.md; no production SLA is claimed.
