# ShopTrack Test Cases: Authentication API

| Field | Value |
|---|---|
| Project | ShopTrack iOS |
| Module | Authentication API (`/auth/register`, `/auth/login`) |
| Document version | 1.0 |
| Author | Mazen Soliman |
| Last executed | 2026-11-29 |
| Build under test | Commit `7ad4884` + uncommitted changes to `Server/index.js` (validation and login) |
| Test type | Functional, negative (manual API testing) |

## 1. Scope

**In scope**
- Account registration: success, input validation, duplicate detection.
- Login: success, invalid credentials, missing input.

**Out of scope (covered in later documents)**
- Product, profile and order endpoints.
- iOS app user interface.
- Performance and security testing beyond basic checks.

## 2. Test environment

| Item | Value |
|---|---|
| OS | macOS 26 |
| Server | Node.js v22.16.0, Express 5.3, running locally on `http://localhost:3000` |
| Client | curl 8.x (terminal) |
| Data | In-memory storage; all users and tokens are cleared when the server restarts |

## 3. Preconditions

1. The server is running (`npm start` in `ShopTrack/Server`).
2. `GET /health` returns `200 {"status":"ok"}`.
3. Test data uses a unique email per run, e.g. `qa.<timestamp>@test.com`, so tests don't collide with earlier runs.

## 4. Test case summary

| ID | Title | Priority | Status |
|---|---|---|---|
| TC001 | Register with valid information | High | Pass |
| TC002 | Register with invalid email format | High | Pass |
| TC003 | Register with password shorter than 8 characters | High | Pass |
| TC004 | Register with an email that is already registered | High | Pass |
| TC005 | Register with an already registered email in different letter case | Medium | Pass |
| TC006 | Register with a required field missing | Medium | Pass |
| TC007 | Login with valid credentials | High | Pass |
| TC008 | Login with incorrect password | High | Pass |
| TC009 | Login with an unregistered email | High | Pass |
| TC010 | Login with empty fields | Medium | Pass |

## 5. Detailed test cases

### TC001: Register with valid information
- **Priority:** High
- **Preconditions:** Email `qa.<timestamp>@test.com` is not registered.
- **Steps:**
  1. Send `POST /auth/register` with header `Content-Type: application/json`.
  2. Body: `{"name":"QA Tester","email":"qa.<timestamp>@test.com","password":"password123"}`
- **Expected result:** `201 Created`. Response contains a `token` and a `user` object with `id`, `name`, `email`. Response does **not** contain the password.
- **Actual result:** `201` with `{"token":"2c7844b4-...","user":{"id":2,"name":"QA Tester","email":"qa.1795993541@test.com"}}`. No password in response.
- **Status:** Pass

### TC002: Register with invalid email format
- **Priority:** High
- **Preconditions:** None
- **Steps:** Send `POST /auth/register` with body `{"name":"QA Tester","email":"mazen@test","password":"password123"}`
- **Expected result:** `400 Bad Request` with an error explaining the email is invalid. No account created.
- **Actual result:** `400` with `{"error":"Invalid email format"}`
- **Status:** Pass

### TC003: Register with password shorter than 8 characters
- **Priority:** High
- **Preconditions:** None
- **Steps:** Send `POST /auth/register` with body `{"name":"QA Tester","email":"seven@test.com","password":"pass123"}` (7 characters)
- **Expected result:** `400` with an error about password length.
- **Actual result:** `400` with `{"error":"Password must be at least 8 characters"}`
- **Status:** Pass

### TC004: Register with an email that is already registered
- **Priority:** High
- **Preconditions:** TC001 passed (email is registered).
- **Steps:** Repeat the TC001 request with the same email.
- **Expected result:** `409 Conflict`. No second account created.
- **Actual result:** `409` with `{"error":"Email already registered"}`
- **Status:** Pass

### TC005: Register with an already registered email in different letter case
- **Priority:** Medium
- **Preconditions:** TC001 passed.
- **Steps:** Send the TC001 request with the email in uppercase, e.g. `QA.<TIMESTAMP>@TEST.COM`.
- **Expected result:** `409`. Emails are case-insensitive, so this is the same account.
- **Actual result:** `409` with `{"error":"Email already registered"}`
- **Status:** Pass

### TC006: Register with a required field missing
- **Priority:** Medium
- **Preconditions:** None
- **Steps:** Send `POST /auth/register` with body `{"email":"noname@test.com","password":"password123"}` (no `name`).
- **Expected result:** `400` with an error listing the required fields.
- **Actual result:** `400` with `{"error":"Name, email and password are required"}`
- **Status:** Pass

### TC007: Login with valid credentials
- **Priority:** High
- **Preconditions:** TC001 passed.
- **Steps:** Send `POST /auth/login` with body `{"email":"qa.<timestamp>@test.com","password":"password123"}`
- **Expected result:** `200 OK` with a new `token` and the `user` object. No password in response.
- **Actual result:** `200` with `{"token":"d4f18778-...","user":{"id":2,"name":"QA Tester","email":"qa.1795993541@test.com"}}`
- **Status:** Pass

### TC008: Login with incorrect password
- **Priority:** High
- **Preconditions:** TC001 passed.
- **Steps:** Send `POST /auth/login` with the registered email and password `wrongpass1`.
- **Expected result:** `401 Unauthorized` with a generic error. No token returned.
- **Actual result:** `401` with `{"error":"Invalid credentials"}`
- **Status:** Pass

### TC009: Login with an unregistered email
- **Priority:** High
- **Preconditions:** `nobody@test.com` is not registered.
- **Steps:** Send `POST /auth/login` with body `{"email":"nobody@test.com","password":"password123"}`
- **Expected result:** `401` with the **same** error message as TC008, so attackers can't tell which emails are registered.
- **Actual result:** `401` with `{"error":"Invalid credentials"}` (identical to TC008).
- **Status:** Pass

### TC010: Login with empty fields
- **Priority:** Medium
- **Preconditions:** None
- **Steps:** Send `POST /auth/login` with body `{}`
- **Expected result:** `400` with an error listing the required fields.
- **Actual result:** `400` with `{"error":"Email and password are required"}`
- **Status:** Pass

## 6. Execution summary

| Total | Passed | Failed | Blocked | Not run |
|---|---|---|---|---|
| 10 | 10 | 0 | 0 | 0 |

**Pass rate:** 100%

## 7. Defects found

None in this run. Defects are logged in `BugReports.md` and as GitHub Issues.

## 8. Observations and known limitations

These are not failures against the current requirements, but they would be raised with the team in a real project:

| ID | Observation | Risk |
|---|---|---|
| OBS-001 | Passwords are stored in plain text in memory. | High in production; acceptable for a local practice server. |
| OBS-002 | Tokens never expire and there is no logout endpoint. | Medium: a leaked token stays valid until the server restarts. |
| OBS-003 | Each login creates an additional valid token; old tokens are never removed. | Low |
| OBS-004 | All data is lost on server restart. | Low for testing; tests must create their own data. |

## 9. Exploratory testing (pending)

To be executed by the tester. Record results here, and log any defects in `BugReports.md`.

| ID | Idea | Result |
|---|---|---|
| EX-01 | Password of exactly 8 vs exactly 7 characters (boundary) | |
| EX-02 | Name of exactly 50 vs 51 characters (boundary) | |
| EX-03 | Email with leading/trailing spaces | |
| EX-04 | Name containing only an emoji | |
| EX-05 | Malformed JSON body (missing `}`) | |
| EX-06 | Password sent as a number | |
| EX-07 | Request without `Content-Type: application/json` header | |
| EX-08 | Token validity after server restart | |
