# Ticket API reference

Base URL: http://127.0.0.1:8080. Ticket writes use JSON; import uses multipart. No authentication in this local application.

## Editable model

```json
{"customer_id":"c1","customer_email":"ada@example.com","customer_name":"Ada","subject":"Login issue","description":"I cannot login to my account.","category":"other","priority":"medium","status":"new","assigned_to":null,"tags":["vip"],"metadata":{"source":"api","browser":"Firefox","device_type":"desktop"},"auto_classify":true}
```

Required: nonblank customer_id/name, plain email address, subject 1–200 Unicode code points after trimming, description 10–2000 Unicode code points. The UI's native length constraints count UTF-16 units, so supplementary characters may face stricter limits.

| Field | Allowed values / defaults |
| --- | --- |
| category | account_access, technical_issue, billing_question, feature_request, bug_report, other; default other |
| priority | urgent, high, medium, low; default medium |
| status | new, in_progress, waiting_customer, resolved, closed; default new |
| assigned_to / tags | nullable string / string array; default null / [] |
| metadata.source | web_form, email, api, chat, phone; default api |
| metadata.browser | string, default empty |
| metadata.device_type | desktop, mobile, tablet, or empty |
| auto_classify | boolean, default false; applied only to create/import |

Ticket responses add server-owned id (UUID v4), created_at/updated_at (UTC RFC3339), nullable resolved_at/classification, manual_override, and decisions. Unknown JSON fields are rejected. PUT replaces editable fields, resetting omitted optional fields to defaults. Entering resolved/closed sets resolved_at if absent, remaining resolved/closed preserves it, and reopening clears it. Do not PUT a full GET response; send only editable fields.

## Endpoints, requests and responses

Create: POST /tickets → 201 ticket and Location header.

```sh
curl -X POST http://127.0.0.1:8080/tickets -H 'Content-Type: application/json' -d '{"customer_id":"c1","customer_email":"ada@example.com","customer_name":"Ada","subject":"Login issue","description":"I cannot login to my account.","auto_classify":true}'
```

List: GET /tickets → 200 ticket array or []. Category, priority and status filters combine with AND; no pagination. Invalid enum filters return 400.

```sh
curl 'http://127.0.0.1:8080/tickets?category=account_access&priority=urgent&status=new'
```

Detail: GET /tickets/:id → 200 ticket or 404.

```sh
# Replace with an ID returned by POST
ID=00000000-0000-4000-8000-000000000000
curl "http://127.0.0.1:8080/tickets/$ID"
```

Replace: PUT /tickets/:id → 200 ticket. Changed category/priority is a manual override, preserved on subsequent edits. PUT never reclassifies automatically.

```sh
curl -X PUT "http://127.0.0.1:8080/tickets/$ID" -H 'Content-Type: application/json' -d '{"customer_id":"c1","customer_email":"ada@example.com","customer_name":"Ada","subject":"Login issue","description":"I cannot login to my account.","category":"account_access","priority":"high","status":"in_progress","tags":[],"metadata":{"source":"api"}}'
```

Delete: DELETE /tickets/:id → 204 empty body; later GET/delete returns 404.

```sh
curl -X DELETE "http://127.0.0.1:8080/tickets/$ID"
```

Classification: POST /tickets/:id/auto-classify → 200 classification; intentionally replaces manual category/priority and appends a decision. Example response:

```json
{"category":"account_access","priority":"medium","confidence":0.8,"reasoning":"rules-v1: category account_access by first matching category group; priority medium by urgent > high > low > medium. Confidence is a rule score, not a probability.","keywords":["login"],"rule_version":"rules-v1"}
```

```sh
curl -X POST "http://127.0.0.1:8080/tickets/$ID/auto-classify"
```

Import: POST /tickets/import?format=csv|json|xml&auto_classify=true|false → 200 summary, even for partial record failures.

```sh
curl -F 'file=@demo/sample_tickets.csv' 'http://127.0.0.1:8080/tickets/import?format=csv&auto_classify=true'
curl -F 'file=@demo/sample_tickets.json' 'http://127.0.0.1:8080/tickets/import?format=json&auto_classify=true'
curl -F 'file=@demo/sample_tickets.xml' 'http://127.0.0.1:8080/tickets/import?format=xml&auto_classify=true'
```

```json
{"total":2,"successful":1,"failed":1,"ids":["<created UUID>"],"errors":[{"record":2,"error":"ticket validation failed","fields":{"customer_email":"must be a plain email address"}}]}
```

Records are 1-based data records, excluding CSV headers, not physical CSV lines. total = successful + failed. Global auto_classify defaults false; true enables all rows, and a per-row true flag also enables classification. Server-generated IDs; repeated imports create new tickets.

JSON: array of editable objects. XML: `<tickets><ticket>…</ticket></tickets>`, nested metadata, `<tags><tag>vip</tag></tags>`. CSV: scalar column names plus metadata.source/browser/device_type; tags is a JSON string array with normal CSV quoting. Required headers: customer_id, customer_email, customer_name, subject, description. Unknown/duplicate CSV headers and unknown JSON fields are rejected; XML ignores unknown elements. DTD/entity declarations are rejected. Samples demonstrate exact representations.

Syntax is fully parsed before writes; malformed documents return 400 and write nothing. Well-formed documents commit valid records individually, with no batch rollback. Metadata/customer/tag lengths are not otherwise separately bounded.

Health: `curl http://127.0.0.1:8080/health` → 200 `{"status":"ok"}`.

## Errors

| HTTP status | Meaning |
| --- | --- |
| 400 | Validation, malformed data/multipart, invalid UUID/filter/import flag, >1,000 records |
| 404 | Missing ticket |
| 405 | Unsupported method (standard Go mux response) |
| 413 | Body >2 MiB, including multipart envelope |
| 415 | Missing/unsupported import format |
| 500 | Storage operation failed |

Application errors: `{"error":"message"}`; validation adds `"fields":{"field":"message"}`. Standard route/method errors may be plain text. Import storage failures appear as individual record errors. JSON request bodies also have the 2 MiB cap.
