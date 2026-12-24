## v0.5.2 (2026-12-24)

### Fix

- **docs**: render illustrated console guide in application

## v0.5.1 (2026-12-24)

### Fix

- update body-parser and expose disabled HMAC in simple mode

## v0.5.0 (2026-12-24)

### Feat

- **ui**: add simple Neon workspace and browser IP detection

## v0.4.3 (2026-10-22)

### Fix

- **auth**: keep OIDC sessions under FWKNOP_DATA_DIR

## v0.4.2 (2026-10-22)

### Fix

- **security**: distrust the compromised eMudhra CAs and refresh the base

## v0.4.1 (2026-07-14)

### Fix

- **docker**: harden runtime image (drop npm, pin base, non-root)
- **ui**: render the segmented active-tab pill (contrast)

## v0.4.0 (2026-07-13)

### Feat

- **ui**: show app version badge in sidebar

## v0.3.0 (2026-07-13)

### Feat

- **docs**: render Mermaid diagrams in the in-app docs viewer
- **ui**: shorten primary action label ("Send knock" → "Knock")

## v0.2.0 (2026-07-13)

### Feat

- **docs**: in-app Markdown documentation viewer
- containerize + GHCR CI/CD, deploy behind reverse proxy
- OpenAPI 3.1 API, OIDC auth with per-endpoint scopes, YAML config

### Fix

- **ui**: correct contrast on view tabs and toggle

## v0.1.0 (2026-06-15)

### Feat

- initial fwknop SPA web console
