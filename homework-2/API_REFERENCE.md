# Support Desk API Reference

This document is for developers who call the Support Desk HTTP API: a small JSON API for creating, importing, searching, updating, deleting and rule-classifying customer support tickets.

## Overview

| Item | Value |
| --- | --- |
| Base URL | `http://127.0.0.1:8080` (default; see [Running the server](#running-the-server)) |
| Authentication | None. The API is intended for local use. |
| Request format | JSON (`POST /tickets`, `PUT /tickets/{id}`) or `multipart/form-data` (`POST /tickets/import`). The `Content-Type` header of JSON requests is not checked, but send `application/json`. |
| Response format | `application/json`, except `204 No Content` responses and the plain-text router errors described in [Errors](#errors). |
| Maximum request size | 2 MiB (2,097,152 bytes) for JSON bodies and for import uploads. |
| Maximum import size | 1000 records per file. |
| Identifiers | Ticket IDs are server-generated UUID v4 strings. |
| Timestamps | UTC, RFC 3339 (for example `2026-12-03T10:00:00Z`; Go may add fractional seconds). |
| Pagination, sorting | Not supported. |
| CORS | The server sends no CORS headers. |

All API responses carry `X-Content-Type-Options: nosniff`.

### Running the server

The server reads two environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `ADDR` | `127.0.0.1:8080` | Listen address |
| `TICKET_DB` | `tickets.db` | SQLite database file (the parent directory must exist) |

Run it from the `homework-2` directory so the bundled frontend (`frontend/dist`, served at `/`) resolves. See `HOWTORUN.md` for setup. The examples below assume the default address.

### Endpoint summary

| Method | Path | Success | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | `200` | Liveness check |
| `POST` | `/tickets` | `201` | Create a ticket |
| `POST` | `/tickets/import` | `200` | Bulk import from CSV, JSON or XML |
| `GET` | `/tickets` | `200` | List tickets, optionally filtered |
| `GET` | `/tickets/{id}` | `200` | Get one ticket |
| `PUT` | `/tickets/{id}` | `200` | Replace a ticket's editable fields |
| `DELETE` | `/tickets/{id}` | `204` | Delete a ticket |
| `POST` | `/tickets/{id}/auto-classify` | `200` | Run rule-based classification |

These are the only API routes the server registers. Every other path under `/` is served by the static file server for the frontend.

---

## Data models

### Editable ticket fields (request body)

Used by `POST /tickets` and `PUT /tickets/{id}`, and by each record of an import.

| Field | Type | Required | Default | Rules |
| --- | --- | --- | --- | --- |
| `customer_id` | string | yes | | Non-empty after trimming whitespace |
| `customer_email` | string | yes | | Plain address such as `ada@example.com`; display-name forms like `Ada <ada@example.com>` are rejected. Trimmed. |
| `customer_name` | string | yes | | Non-empty after trimming |
| `subject` | string | yes | | 1 to 200 characters after trimming (counted as Unicode code points) |
| `description` | string | yes | | 10 to 2000 characters (counted as Unicode code points; not trimmed) |
| `category` | string | no | `other` | One of `account_access`, `technical_issue`, `billing_question`, `feature_request`, `bug_report`, `other` |
| `priority` | string | no | `medium` | One of `urgent`, `high`, `medium`, `low` |
| `status` | string | no | `new` | One of `new`, `in_progress`, `waiting_customer`, `resolved`, `closed` |
| `assigned_to` | string or `null` | no | `null` | Not validated |
| `tags` | array of strings | no | `[]` | Not validated |
| `metadata.source` | string | no | `api` | One of `web_form`, `email`, `api`, `chat`, `phone` |
| `metadata.browser` | string | no | `""` | Free text |
| `metadata.device_type` | string | no | `""` | `desktop`, `mobile`, `tablet`, or empty |
| `auto_classify` | boolean | no | `false` | On create and import, `true` classifies the ticket right away. Ignored on `PUT`. Always `false` in responses. |

Unknown JSON fields are rejected (`400`). A JSON body must contain exactly one JSON value.

### Ticket (response)

A ticket is the editable fields plus server-owned fields.

```json
{
  "customer_id": "c1",
  "customer_email": "ada@example.com",
  "customer_name": "Ada",
  "subject": "Login issue",
  "description": "I cannot login to my account.",
  "category": "account_access",
  "priority": "medium",
  "status": "new",
  "assigned_to": null,
  "tags": [],
  "metadata": { "source": "api", "browser": "", "device_type": "" },
  "auto_classify": false,
  "id": "3f1c2a64-8d0e-4b7a-9c55-0a1b2c3d4e5f",
  "created_at": "2026-12-03T10:00:00Z",
  "updated_at": "2026-12-03T10:00:00Z",
  "resolved_at": null,
  "classification": {
    "category": "account_access",
    "priority": "medium",
    "confidence": 0.8,
    "reasoning": "rules-v1: category account_access by first matching category group; priority medium by urgent > high > low > medium. Confidence is a rule score, not a probability.",
    "keywords": ["login"],
    "rule_version": "rules-v1"
  },
  "manual_override": false,
  "decisions": [
    {
      "at": "2026-12-03T10:00:00Z",
      "trigger": "creation",
      "previous_category": "other",
      "previous_priority": "medium",
      "result": {
        "category": "account_access",
        "priority": "medium",
        "confidence": 0.8,
        "reasoning": "rules-v1: category account_access by first matching category group; priority medium by urgent > high > low > medium. Confidence is a rule score, not a probability.",
        "keywords": ["login"],
        "rule_version": "rules-v1"
      }
    }
  ]
}
```

| Server-owned field | Type | Description |
| --- | --- | --- |
| `id` | string | UUID v4 |
| `created_at` | string | Creation time (UTC) |
| `updated_at` | string | Last change time (UTC); also changed by `auto-classify` |
| `resolved_at` | string or `null` | Set when a ticket is created with, or moved to, `resolved` or `closed`; preserved while it stays resolved or closed; cleared to `null` when the status moves back to another value |
| `classification` | object or `null` | The most recent automatic [classification result](#classification-result); `null` if the ticket was never auto-classified |
| `manual_override` | boolean | `true` after a `PUT` changes `category` or `priority`; reset to `false` by the next automatic classification |
| `decisions` | array | [Decision history](#decision-history), oldest first; `[]` if empty |

### Classification result

Returned by `POST /tickets/{id}/auto-classify` and stored in a ticket's `classification` field.

| Field | Type | Description |
| --- | --- | --- |
| `category` | string | One of the category values |
| `priority` | string | One of the priority values |
| `confidence` | number | `0.8` if a category keyword matched, otherwise `0.3`. This is a rule score, not a probability. |
| `reasoning` | string | Human-readable explanation. Raw responses show `>` as `\u003e` (Go's JSON encoder escapes `<`, `>`, `&`); any JSON parser decodes it back |
| `keywords` | array of strings | Keywords that matched (`[]` if none) |
| `rule_version` | string | `rules-v1` for automatic results, `manual` for manual overrides |

Rules (`rules-v1`): the text analysed is the subject and description, lower-cased. Keywords match whole words only.

| Category (checked in this order; the first group with a match wins) | Keywords |
| --- | --- |
| `account_access` | `login`, `password`, `2fa`, `can't access` |
| `billing_question` | `payment`, `invoice`, `refund`, `billing` |
| `bug_report` | `steps to reproduce`, `reproduction steps`, `reproducible` |
| `technical_issue` | `bug`, `error`, `crash`, `crashes`, `production down` |
| `feature_request` | `feature`, `enhancement`, `suggestion` |
| none of the above | `other` |

| Priority (first matching level wins) | Keywords |
| --- | --- |
| `urgent` | `can't access`, `critical`, `production down`, `security` |
| `high` | `important`, `blocking`, `asap` |
| `low` | `minor`, `cosmetic`, `suggestion` |
| none of the above | `medium` |

`keywords` lists every matched category keyword followed by any further matched priority keyword.

### Decision history

Every ticket exposes a `decisions` array. An entry is appended when a ticket is auto-classified (on creation, on import with auto-classification, or through the explicit endpoint) and when a `PUT` changes `category` or `priority`.

| Field | Type | Description |
| --- | --- | --- |
| `at` | string | Time of the change (UTC) |
| `trigger` | string | `creation`, `explicit` (auto-classify endpoint) or `manual_override` (`PUT`) |
| `previous_category` | string | Category before the change |
| `previous_priority` | string | Priority before the change |
| `result` | object | A [classification result](#classification-result). For `manual_override` entries: the new `category` and `priority`, `confidence` `0`, `keywords` `[]`, `rule_version` `manual` and a fixed `reasoning` text. |

### Import summary

Returned by `POST /tickets/import`.

```json
{
  "total": 2,
  "successful": 1,
  "failed": 1,
  "ids": ["3f1c2a64-8d0e-4b7a-9c55-0a1b2c3d4e5f"],
  "errors": [
    {
      "record": 2,
      "error": "ticket validation failed",
      "fields": {
        "customer_email": "must be a plain email address",
        "description": "must contain 10–2000 characters",
        "subject": "must contain 1–200 characters"
      }
    }
  ]
}
```

| Field | Type | Description |
| --- | --- | --- |
| `total` | integer | Records found in the file |
| `successful` | integer | Tickets created |
| `failed` | integer | Records rejected |
| `ids` | array of strings | IDs of created tickets, in file order (`[]` if none) |
| `errors` | array | One entry per rejected record (`[]` if none) |
| `errors[].record` | integer | 1-based position of the record in the file |
| `errors[].error` | string | `ticket validation failed` for validation problems, otherwise a parser message (for example an unknown JSON field, or an invalid `tags` or `auto_classify` cell in CSV) |
| `errors[].fields` | object | Present only for validation failures: field name to message |

---

## Errors

Application errors are JSON objects with an `error` string.

```json
{ "error": "ticket not found" }
```

Validation failures also carry a `fields` object mapping each invalid field to a message:

```json
{
  "error": "ticket validation failed",
  "fields": {
    "customer_id": "required",
    "description": "must contain 10–2000 characters"
  }
}
```

Possible field keys and messages: `customer_id` / `customer_name` (`required`); `customer_email` (`must be a plain email address`); `subject` (`must contain 1–200 characters`); `description` (`must contain 10–2000 characters`); `category`, `priority`, `status` (`invalid category`, `invalid priority`, `invalid status`); `metadata.source` (`invalid source`); `metadata.device_type` (`invalid device type`).

| Status | When | Body |
| --- | --- | --- |
| `400 Bad Request` | Validation failure on create or update | `{"error":"ticket validation failed","fields":{...}}` |
| `400 Bad Request` | Malformed JSON, unknown field, empty body, wrong value type, or more than one JSON value | `{"error":"invalid ticket JSON: <detail>"}` |
| `400 Bad Request` | Path ID is not a valid UUID v4 (any `/tickets/<id>...` path other than `/tickets/import`) | `{"error":"invalid ticket UUID"}` |
| `400 Bad Request` | List filter value not allowed | `{"error":"invalid category filter"}` (or `priority`, `status`) |
| `400 Bad Request` | Import: `auto_classify` query value other than `true`/`false` | `{"error":"auto_classify must be true or false"}` |
| `400 Bad Request` | Import: body is not valid multipart, or part `file` is missing | `{"error":"invalid multipart upload or file exceeds 2 MiB"}` or `{"error":"multipart field 'file' is required"}` |
| `400 Bad Request` | Import: file cannot be parsed, or has more than 1000 records | `{"error":"invalid <format> file: <detail>"}` |
| `404 Not Found` | No ticket with that (valid) ID | `{"error":"ticket not found"}` |
| `413 Payload Too Large` | JSON body or import upload larger than 2 MiB | `{"error":"request exceeds 2 MiB"}` (JSON) or `{"error":"invalid multipart upload or file exceeds 2 MiB"}` (import) |
| `415 Unsupported Media Type` | Import: `format` query missing or not `csv`, `json`, `xml` | `{"error":"format must be csv, json, or xml"}` |
| `500 Internal Server Error` | Storage failure | `{"error":"storage operation failed"}` |

Notes:

- `PUT` validates the body before looking up the ticket, so an invalid body for a non-existent ID returns `400`, not `404`.
- If several list filters are invalid, which one is named in the error is not specified.
- Requests the router does not match (an unknown path, or a method not registered for a route) are not answered with this JSON format. They return the standard Go plain-text `404`/`405` responses.
- A rejected import record does not produce an HTTP error; it appears in `errors` of a `200` response.

---

## Endpoints

### GET /health

Returns `200 OK`.

```sh
curl -i http://127.0.0.1:8080/health
```

```json
{ "status": "ok" }
```

### POST /tickets

Creates a ticket. Body: [editable ticket fields](#editable-ticket-fields-request-body). Responds `201 Created` with the ticket and a `Location: /tickets/{id}` header.

With `"auto_classify": true`, the ticket is classified during creation. The classifier then overwrites `category` and `priority`, whatever was sent, and fills `classification` and `decisions` (trigger `creation`).

```sh
curl -i -X POST http://127.0.0.1:8080/tickets \
  -H 'Content-Type: application/json' \
  -d '{
    "customer_id": "c1",
    "customer_email": "ada@example.com",
    "customer_name": "Ada",
    "subject": "Login issue",
    "description": "I cannot login to my account.",
    "auto_classify": true
  }'
```

Response `201 Created`: the ticket shown under [Ticket (response)](#ticket-response). Without `auto_classify`, `classification` is `null`, `decisions` is `[]`, and `category`/`priority` keep the submitted values or defaults (`other`/`medium`).

Errors: `400` (validation, invalid JSON), `413`.

### POST /tickets/import

Creates tickets in bulk from an uploaded CSV, JSON or XML file.

| Part | Where | Description |
| --- | --- | --- |
| `format` | query, required | `csv`, `json` or `xml`; otherwise `415` |
| `auto_classify` | query, optional | `true` or `false` (empty means `false`); anything else is `400`. When `true`, every created ticket is auto-classified. A record's own `auto_classify` value can also enable it (the two are OR-ed). |
| `file` | multipart form field, required | The file to import, at most 2 MiB |

Behaviour:

- Records are validated and created one by one. Invalid records are reported in the summary and do not stop the rest. The response is `200 OK` with an [import summary](#import-summary) even if every record failed.
- A file that cannot be parsed at all (broken syntax, wrong structure, unknown CSV column) fails the whole request with `400` and creates nothing. More than 1000 records fails with `400` as well.
- Importing the same file again creates new tickets; there is no de-duplication.

File formats (the record fields are the [editable fields](#editable-ticket-fields-request-body)):

| Format | Structure |
| --- | --- |
| `json` | A top-level array of ticket objects. Unknown fields make that record fail (other records are still imported). |
| `csv` | First row is a header. Required columns: `customer_id`, `customer_email`, `customer_name`, `subject`, `description`. Optional columns: `category`, `priority`, `status`, `assigned_to`, `tags`, `metadata.source`, `metadata.browser`, `metadata.device_type`, `auto_classify`. Duplicate or unknown columns reject the file. `tags` is a JSON string array in the cell (for example `"[""a"",""b""]"`). `auto_classify` accepts values such as `true`/`false`. A UTF-8 byte order mark is accepted. An empty `assigned_to` cell is stored as an empty string, not `null`. |
| `xml` | Root `<tickets>` containing `<ticket>` elements whose children are named like the fields; tags are `<tags><tag>..</tag></tags>`, metadata is `<metadata><source>..</source>..</metadata>`. DTD and entity declarations are rejected. Unknown elements are ignored. |

```sh
# CSV with auto-classification
curl -X POST \
  -F 'file=@demo/sample_tickets.csv' \
  'http://127.0.0.1:8080/tickets/import?format=csv&auto_classify=true'

# JSON
curl -X POST \
  -F 'file=@demo/sample_tickets.json' \
  'http://127.0.0.1:8080/tickets/import?format=json'

# XML
curl -X POST \
  -F 'file=@demo/sample_tickets.xml' \
  'http://127.0.0.1:8080/tickets/import?format=xml'
```

Response `200 OK` (here for `tests/fixtures/mixed_tickets.json`, one valid and one invalid record):

```json
{
  "total": 2,
  "successful": 1,
  "failed": 1,
  "ids": ["3f1c2a64-8d0e-4b7a-9c55-0a1b2c3d4e5f"],
  "errors": [
    {
      "record": 2,
      "error": "ticket validation failed",
      "fields": {
        "customer_email": "must be a plain email address",
        "description": "must contain 10–2000 characters",
        "subject": "must contain 1–200 characters"
      }
    }
  ]
}
```

The repository samples contain 50 (CSV), 20 (JSON) and 30 (XML) valid tickets.

Errors: `400`, `413`, `415` (see [Errors](#errors)).

### GET /tickets

Lists all tickets as a JSON array (`[]` when none match). The list is not paginated and is ordered by ticket ID (a random UUID), not by creation time.

| Query parameter | Allowed values |
| --- | --- |
| `category` | `account_access`, `technical_issue`, `billing_question`, `feature_request`, `bug_report`, `other` |
| `priority` | `urgent`, `high`, `medium`, `low` |
| `status` | `new`, `in_progress`, `waiting_customer`, `resolved`, `closed` |

Filters are exact and case-sensitive and are combined with AND. An empty value (for example `?status=`) means no filter. Other query parameters are ignored. An invalid value returns `400` with `{"error":"invalid <name> filter"}`.

```sh
# All tickets
curl http://127.0.0.1:8080/tickets

# Single filter
curl 'http://127.0.0.1:8080/tickets?status=new'

# Combined filters
curl 'http://127.0.0.1:8080/tickets?category=account_access&priority=urgent&status=in_progress'
```

Response `200 OK`: an array of [tickets](#ticket-response).

### GET /tickets/{id}

Returns one ticket.

```sh
curl http://127.0.0.1:8080/tickets/3f1c2a64-8d0e-4b7a-9c55-0a1b2c3d4e5f
```

Response `200 OK`: a [ticket](#ticket-response). Errors: `400` (ID is not a UUID v4), `404`.

### PUT /tickets/{id}

Replaces the ticket's editable fields. The body is the full set of [editable fields](#editable-ticket-fields-request-body) and the required fields must be present. Optional fields you omit are reset to their defaults (`category` `other`, `priority` `medium`, `status` `new`, `assigned_to` `null`, `tags` `[]`, `metadata` defaults). `auto_classify` is ignored. Server-owned fields (`id`, `created_at`, `classification`, `decisions`) cannot be set, and sending them is rejected as an unknown field, so do not send back a full `GET` response unchanged.

Side effects:

- `updated_at` is refreshed.
- `resolved_at` follows the status as described under [Ticket (response)](#ticket-response).
- If `category` or `priority` differs from the stored value, `manual_override` becomes `true` and a `manual_override` entry is appended to `decisions`. The stored `classification` is left unchanged.

```sh
curl -i -X PUT http://127.0.0.1:8080/tickets/3f1c2a64-8d0e-4b7a-9c55-0a1b2c3d4e5f \
  -H 'Content-Type: application/json' \
  -d '{
    "customer_id": "c1",
    "customer_email": "ada@example.com",
    "customer_name": "Ada",
    "subject": "Login issue",
    "description": "I cannot login to my account.",
    "category": "account_access",
    "priority": "urgent",
    "status": "in_progress",
    "assigned_to": "agent-7",
    "tags": ["vip"]
  }'
```

Response `200 OK`: the updated [ticket](#ticket-response). Here `manual_override` is `true`, `assigned_to` is `"agent-7"`, and `decisions` gains an entry such as:

```json
{
  "at": "2026-12-03T10:05:00Z",
  "trigger": "manual_override",
  "previous_category": "account_access",
  "previous_priority": "medium",
  "result": {
    "category": "account_access",
    "priority": "urgent",
    "confidence": 0,
    "reasoning": "Agent override; previous automatic result retained separately",
    "keywords": [],
    "rule_version": "manual"
  }
}
```

Errors: `400` (validation, invalid JSON, invalid UUID), `404`, `413`.

### DELETE /tickets/{id}

Deletes a ticket permanently. Responds `204 No Content` with an empty body.

```sh
curl -i -X DELETE http://127.0.0.1:8080/tickets/3f1c2a64-8d0e-4b7a-9c55-0a1b2c3d4e5f
```

Errors: `400` (invalid UUID), `404` (including a second delete of the same ticket).

### POST /tickets/{id}/auto-classify

Classifies the stored ticket from its current subject and description using the [rules](#classification-result). No request body is needed.

Side effects: the ticket's `category` and `priority` are overwritten with the result (replacing any manual values), `classification` is set, `manual_override` becomes `false`, `updated_at` is refreshed, and a `decisions` entry with trigger `explicit` is appended.

```sh
curl -i -X POST http://127.0.0.1:8080/tickets/3f1c2a64-8d0e-4b7a-9c55-0a1b2c3d4e5f/auto-classify
```

Response `200 OK`: only the [classification result](#classification-result), not the whole ticket. Fetch the ticket to see the updated fields.

```json
{
  "category": "account_access",
  "priority": "medium",
  "confidence": 0.8,
  "reasoning": "rules-v1: category account_access by first matching category group; priority medium by urgent > high > low > medium. Confidence is a rule score, not a probability.",
  "keywords": ["login"],
  "rule_version": "rules-v1"
}
```

Errors: `400` (invalid UUID), `404`.

---

## Example lifecycle

```sh
BASE=http://127.0.0.1:8080

# 1. Create (note the id in the response and the Location header)
curl -i -X POST $BASE/tickets -H 'Content-Type: application/json' \
  -d '{"customer_id":"c1","customer_email":"ada@example.com","customer_name":"Ada","subject":"Login issue","description":"I cannot login to my account."}'

# 2. Classify it, then read it back
curl -X POST $BASE/tickets/<id>/auto-classify
curl $BASE/tickets/<id>

# 3. List new account-access tickets
curl "$BASE/tickets?category=account_access&status=new"

# 4. Delete
curl -i -X DELETE $BASE/tickets/<id>
```

## Limitations

- No authentication, authorization, rate limiting or CORS support.
- No pagination, sorting or text search; list filters cover only `category`, `priority` and `status`.
- Request bodies and import files are limited to 2 MiB; imports to 1000 records.
- The classifier is keyword-based (`rules-v1`) and works on English keywords only.
- Import is not idempotent: repeating an upload creates duplicate tickets.
