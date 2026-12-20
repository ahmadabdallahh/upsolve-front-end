# Security Policy

## Reporting a vulnerability

Email **support@upsolve.xyz** with the affected route, reproduction steps, and impact. Please do not open a public issue before a fix is available. We aim to acknowledge reports within 72 hours.

The machine-readable policy is served at `/.well-known/security.txt` (and `/security.txt`).

## Scope

- Frontend: `https://upsolve.xyz`
- API: `https://upsolve-backend.vercel.app/api/v1`
- Shared report links use opaque 90-day tokens; treat them as sensitive.

## Baseline controls

- Session cookies are `HttpOnly`, `SameSite`, and `Secure` in production; CSRF tokens rotate on login.
- Auth-sensitive rate limits fail closed when Redis is configured but unavailable.
- Inputs are validated with strict schemas; secrets are read from environment variables and never committed.
- Share tokens are hashed for lookup and encrypted at rest; tokens are excluded from analytics and referrers.
