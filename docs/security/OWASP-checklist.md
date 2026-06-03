# OWASP Top 10 Security Checklist — Expense Tracker

Reviewed against OWASP Top 10 (2021). Status as of Sprint 5.

---

## A01 — Broken Access Control

| Control | Status | Implementation |
|---------|--------|----------------|
| All protected routes require valid JWT | ✅ | `authMiddleware.ts` applied to every router except `/api/auth/*` and `/api/health` |
| Users can only access their own data | ✅ | `userId` extracted from JWT and scoped in all DB queries; 403 returned on ownership mismatch |
| No insecure direct object references | ✅ | MongoDB ObjectIds validated; cross-user fetch returns 404/403 |

---

## A02 — Cryptographic Failures

| Control | Status | Implementation |
|---------|--------|----------------|
| Passwords hashed with bcrypt (cost 12) | ✅ | `authService.ts` — `bcrypt.hash(password, 12)` |
| JWT signed with HS256, secrets ≥ 32 chars | ✅ | `jose` library; secrets from env vars |
| Refresh tokens stored as SHA-256 hashes | ✅ | Raw token never stored; only hex digest in `refreshTokenHashes[]` |
| Sensitive fields stripped from responses | ✅ | `password` and `refreshTokenHashes` never included in API responses |
| HTTPS enforced in production | ✅ | `Strict-Transport-Security` header set when `NODE_ENV=production`; Render provides TLS |

---

## A03 — Injection

| Control | Status | Implementation |
|---------|--------|----------------|
| All inputs validated with Zod before DB | ✅ | Zod schemas on every POST/PUT endpoint |
| NoSQL `$`-operator injection blocked | ✅ | `noSqlGuardMiddleware.ts` — recursive key scan, rejects any `$`-prefixed key in request body |
| No string interpolation in queries | ✅ | MongoDB driver used with typed objects; no raw query strings |

---

## A04 — Insecure Design

| Control | Status | Implementation |
|---------|--------|----------------|
| Refresh tokens rotated on use | ✅ | Old hash removed, new hash added on every `/auth/refresh` |
| Generic error messages on auth failures | ✅ | Login returns `"Invalid credentials"` regardless of which field is wrong |
| Data scoped per user at repository layer | ✅ | `userId` filter on every collection query |

---

## A05 — Security Misconfiguration

| Control | Status | Implementation |
|---------|--------|----------------|
| Security response headers set | ✅ | `securityHeadersMiddleware.ts` — X-Content-Type-Options, X-Frame-Options, X-XSS-Protection, Referrer-Policy, HSTS |
| CORS restricted to frontend origin | ✅ | `FRONTEND_URL` env var; no wildcard `*` |
| No sensitive data in error responses | ✅ | Generic 500 messages; stack traces only in server logs |
| Env vars used for all secrets | ✅ | No hardcoded credentials; `.env` excluded from git via `.gitignore` |

---

## A06 — Vulnerable and Outdated Components

| Control | Status | Implementation |
|---------|--------|----------------|
| Dependencies pinned and audited | ⚠️ | `npm audit` run; no critical vulnerabilities at time of review. Monitor via Dependabot. |
| Deno imports version-locked | ✅ | `deno.json` imports pin exact versions (e.g. `hono@4`, `mongodb@6`) |

---

## A07 — Identification and Authentication Failures

| Control | Status | Implementation |
|---------|--------|----------------|
| Rate limiting on login (5 req/min/IP) | ✅ | `rateLimitMiddleware.ts` — sliding window, returns 429 + `Retry-After` |
| Passwords min 8 chars enforced | ✅ | Zod schema on register and change-password endpoints |
| JWT access tokens short-lived (15 min) | ✅ | `authService.ts` — `expiresIn: "15m"` |
| Refresh tokens expire (7d / 30d) | ✅ | httpOnly cookie; `rememberMe` toggles 7d vs 30d |
| Logout invalidates refresh token server-side | ✅ | Hash removed from `refreshTokenHashes[]` on logout |

---

## A08 — Software and Data Integrity Failures

| Control | Status | Implementation |
|---------|--------|----------------|
| CI pipeline validates builds before deploy | ✅ | `.github/workflows/ci.yml` — type-check + tests must pass |
| No unsigned or unverified JWT accepted | ✅ | `jose` verifies signature and expiry on every request |

---

## A09 — Security Logging and Monitoring Failures

| Control | Status | Implementation |
|---------|--------|----------------|
| HTTP request logging | ✅ | Hono `logger()` middleware logs method, path, status, duration |
| Auth failures logged | ✅ | Server logs 401/403 responses with IP visible in Render logs |
| Rate limit breaches logged | ⚠️ | 429 visible in access logs; no dedicated alert. Add Render alerts in production. |

---

## A10 — Server-Side Request Forgery (SSRF)

| Control | Status | Implementation |
|---------|--------|----------------|
| No user-controlled URLs fetched server-side | ✅ | API makes no outbound HTTP requests based on user input |
| MongoDB connection string from env only | ✅ | `MONGO_URI` env var; never user-supplied |

---

## Summary

| Category | Status |
|----------|--------|
| A01 Broken Access Control | ✅ Covered |
| A02 Cryptographic Failures | ✅ Covered |
| A03 Injection | ✅ Covered |
| A04 Insecure Design | ✅ Covered |
| A05 Security Misconfiguration | ✅ Covered |
| A06 Vulnerable Components | ⚠️ Monitor via Dependabot |
| A07 Auth Failures | ✅ Covered |
| A08 Data Integrity | ✅ Covered |
| A09 Logging & Monitoring | ⚠️ Basic logging; add production alerting |
| A10 SSRF | ✅ Not applicable |
