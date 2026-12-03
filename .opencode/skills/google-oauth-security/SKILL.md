---
name: google-oauth-security
description: Use when implementing Google or GitHub OAuth2 login, JWT issuance/validation, refresh tokens, logout, RBAC, or session handling in backend auth routes and frontend login/signup.
---

# Google/GitHub OAuth + Session Security

## OAuth flow
- Use the provider authorization-code flow; generate a cryptographically random `state` and verify it on callback.
- For Google, use PKCE where supported; never put client secrets in the frontend.
- Redirect URIs must exactly match registered values; read them from backend env.

## JWT
- Issue short-lived access tokens; include `sub`, `iat`, `exp`, and roles/scopes. Sign with `SECRET_KEY` from env.
- Validate signature, `exp`, and issuer/audience on every protected request via the shared auth dependency.
- For refresh: rotate tokens, store server-side, support revocation on logout.

## Sessions & transport
- Prefer `HttpOnly`, `Secure`, `SameSite` cookies for browser sessions; avoid localStorage for long-lived tokens.
- Set CORS to the exact frontend origin (`FRONTEND_URL`), not `*` when credentials are used.

## RBAC
- Derive roles server-side; never trust a role/email claim from the client.
- Enforce authorization in the route/service, not only in UI.

## Verification
- Reject expired/invalid tokens with 401; do not leak whether an email exists.
- Rate-limit login/register and OAuth callbacks (existing limiter).

## Verify
```powershell
python -m pytest tests/test_security_fixes.py -q
uvx ruff check src tests
```
Never log tokens, codes, or secrets.
