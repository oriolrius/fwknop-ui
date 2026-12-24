<div align="center">

# fwknop · SPA console

**A modern, responsive web console for the [fwknop](https://github.com/mrash/fwknop) Single Packet Authorization (SPA) client.**

Knock to open a port, manage per‑host favorites and execution history, and inspect a precise wire‑level breakdown of exactly what gets sent — all from a clean tactical UI that drives the *real* `fwknop` binary.

[![release](https://img.shields.io/github/v/release/oriolrius/fwknop-ui?sort=semver)](https://github.com/oriolrius/fwknop-ui/releases)
[![commitizen friendly](https://img.shields.io/badge/commitizen-friendly-brightgreen.svg)](http://commitizen.github.io/cz-cli/)
![stack](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)
![node](https://img.shields.io/badge/Node-%E2%89%A518-339933?logo=node.js&logoColor=white)

</div>

---

## Illustrated guide

Start with the [Console walkthrough](docs/getting-started/04-console-tour.md). It complements the existing protocol, host setup and service guides.

![Simple mode and favorites](docs/assets/simple-favorites.png)

## Earlier interface screenshots

These captures document the earlier layout. The walkthrough above shows the current Simple/Advanced workspace.

|  |  |
|:---|:---|
| **Send a knock** — the main console maps every `fwknop` flag to a field, with a live redacted command preview. | **Wire-level spec sheet** — an `(i)` click shows exactly what the packet carries and what `fwknopd` does with it. |
| [![Knock — dark theme](docs/assets/knock-dark.png)](docs/assets/knock-dark.png) | [![SPA transmission spec sheet](docs/assets/spec-sheet.png)](docs/assets/spec-sheet.png) |
| **Blueprint light theme** — follows system preference; the toggle persists. | **Built-in docs** — a bundled guide with rendered Mermaid sequence diagrams. |
| [![Knock — light theme](docs/assets/knock-light.png)](docs/assets/knock-light.png) | [![In-app documentation viewer](docs/assets/docs.png)](docs/assets/docs.png) |

> Screenshots use placeholder hosts (`*.example.com`) and documentation IPs (`203.0.113.0/24`).

## Why

[Single Packet Authorization](http://www.cipherdyne.org/fwknop/) hides a service (typically SSH) behind a default‑drop firewall and only opens it after a single, encrypted, authenticated, replay‑proof UDP packet — a hardened successor to port knocking. The reference client, `fwknop`, is a powerful CLI with a *lot* of flags.

**fwknop · SPA console** wraps that CLI in a UI so you can:

- send a knock without memorizing flags,
- keep one reusable preset per host,
- load settings from history, review them and send a new request,
- and understand precisely what the packet contains and what the server will do with it.

It does **not** reimplement the SPA protocol — the backend executes the audited `fwknop` binary, so the crypto and on‑wire format are exactly the real client's.

## Features

- 🎯 **Full option coverage** — every meaningful `fwknop` client flag mapped to a form field: target, source‑IP mode (`-a` / `-R` / `-s`), crypto & keys, transport, NAT (`-N`), server‑command (`-C`), spoofing, GPG mode, verbosity, and a raw passthrough for anything else.
- ⭐ **Favorites (presets)** — save a configuration, load it and check the IP before sending. One preset per host.
- 🕓 **History** — every execution is logged; click to reload settings and inspect the recorded result.
- ℹ️ **SPA spec sheet** — an `(i)` button renders a compact, precise, wire‑level description derived from the current options: transport, FKO payload fields, cipher/HMAC and key source, and the exact ordered steps `fwknopd` performs server‑side.
- ⏱️ **Access‑window countdown** — after a successful knock, a ring visualizes the estimated firewall‑rule lifetime.
- 🧪 **Dry run** — the `-T` toggle builds the SPA packet without sending it.
- 🌓 **Dark / light themes** — a tactical dark deck and a blueprint‑paper light mode; follows system preference, toggle persists.
- 📱 **Fully responsive** — favorites above the form and history below, with responsive fields for desktop, tablet and phone.
- 🔑 **Optional Debug preview** — open **Debug → Show generated command** to inspect the `fwknop …` invocation updates as you type, with all secrets redacted.

## Security model

This tool can open firewall ports on your behalf — treat it accordingly.

- **It runs the real client.** The backend builds an **argv array** and calls `fwknop` via `execFile` — no shell, so values can't be injected.
- **Secrets never leave their home.** The recommended setup keeps keys in `~/.fwknoprc` stanzas; the UI only reads stanza *names* (plus non‑secret hints) and passes `-n <stanza>` so `fwknop` reads the keys itself. Keys are **never** stored by the app in that mode.
- **Redaction everywhere.** Any keys entered inline are shown as `••••••` in the command preview and history. (Their real values are kept only locally in `server/data/`, gitignored, solely to support relaunch — prefer the stanza approach to avoid storing them at all.)
- **Protect the listener.** Restrict network access and enable OIDC before exposing the app. A localhost URL does not imply a loopback-only listener.

> fwknop SPA is symmetric: the AES (Rijndael) key and the HMAC key are **shared secrets** that must match on both client and server. Guard `~/.fwknoprc` and each server's `access.conf`.

## Architecture

```
web/      React + Vite + TypeScript SPA  (framer-motion, lucide-react)
server/   Node / Express — spawns the fwknop binary, JSON store
          lib/fwknop.js   option-object → argv mapper + runner (+ secret redaction)
          lib/store.js    presets.json / history.json   (server/data/, gitignored)
          lib/rc.js       parses ~/.fwknoprc to list named stanzas (names + non-secret hints only)
```

The frontend talks to a thin REST API (`/api/meta`, `/api/preview`, `/api/knock`, `/api/presets`, `/api/history`). In production the server also serves the built UI, so it's a single process.

## Requirements

- **Node ≥ 18**
- The **fwknop client** installed and on `PATH` (Debian/Ubuntu: `apt install fwknop-client`). Override with `FWKNOP_BIN`.
- A working SPA **server** (`fwknopd`) to knock — see the [fwknop docs](https://github.com/mrash/fwknop).

## Quick start

```bash
git clone https://github.com/oriolrius/fwknop-ui.git
cd fwknop-ui

npm run setup        # install server + web dependencies

# production (single process serves the built UI)
npm run build
npm start            # → http://localhost:8787

# development (hot reload; Vite on :5173 proxies /api to :8787)
npm run dev          # → http://localhost:5173
```

Run it on the machine where `fwknop` and `~/.fwknoprc` live.

### Configuration

Settings come from a YAML file (`config.yaml`, gitignored) merged over built‑in
defaults; copy [`config.example.yaml`](config.example.yaml) to get started. Point
elsewhere with `CONFIG_FILE=/path/to/config.yaml`. Secrets should use
`${ENV_VAR}` interpolation rather than being written into the file.

A few environment variables still override the matching settings for backward
compatibility:

| Env var     | Default       | Purpose                                  |
|-------------|---------------|------------------------------------------|
| `PORT`      | `8787`        | server / API port                        |
| `FWKNOP_BIN`| `fwknop`      | path to the fwknop client binary         |
| `FWKNOPRC`  | `~/.fwknoprc` | rc file scanned for named stanzas         |
| `CONFIG_FILE` | `./config.yaml` | path to the YAML config file           |

## API & OpenAPI

The frontend talks to a REST API documented as an **OpenAPI 3.1** spec generated
from the server's schemas:

- **`GET /api/openapi.json`** — the machine‑readable spec.
- **`GET /api/docs`** — interactive Swagger UI.

Endpoints: `GET /api/meta`, `POST /api/preview`, `POST /api/knock`,
`GET/POST/DELETE /api/presets`, `GET/DELETE /api/history`, and `GET /api/auth/me`.

## Authentication (OIDC)

Auth is **off by default** — the console runs without access controls. Set `auth.enabled: true` in `config.yaml` to require sign‑in against
any OpenID Connect provider (Keycloak, Authentik, Authelia, …). Two ways in:

- **Browser** — OIDC Authorization Code + PKCE; the SPA shows a sign‑in gate and
  the server keeps an httpOnly cookie session.
- **API** — send `Authorization: Bearer <access_token>`; the token is verified
  against the IdP's JWKS. Great for scripting against the documented OAS.

**Per‑endpoint scopes** are configured under `auth.require` and grouped as
`read` (meta/preview/presets/history reads), `knock` (sending a packet), and
`write` (mutating presets/history). A request passes a group if its
scopes/claims contain **any** listed value; an empty list means "any
authenticated user". Disabling auth makes all scope checks pass‑through.

```yaml
auth:
  enabled: true
  issuer: https://idp.example.com/realms/main
  clientId: fwknop-ui
  clientSecret: ${AUTH_CLIENT_SECRET}
  redirectUri: http://localhost:8787/auth/callback
  session: { secret: ${AUTH_SESSION_SECRET} }
  require:
    read:  [fwknop:read]
    knock: [fwknop:knock]
    write: [fwknop:write]
```

## Testing

```bash
npm test            # server (vitest + supertest + mock OIDC) and web (vitest + jsdom)
```

The suite needs neither a real `fwknop` binary (a fake stands in) nor a real
IdP (an in‑process `oauth2-mock-server` issues tokens), so it runs anywhere.

## Managing multiple hosts

Two supported workflows:

1. **One `~/.fwknoprc` stanza per host (recommended).** Each stanza holds its own keys, server, access request and allow‑IP. The UI lists every stanza in the **Server profile** dropdown in Simple (or **Config stanza** in Advanced); selecting one runs `fwknop -n <host>` and the keys stay in the rc file. Save a favorite per host that references its stanza.

   Add a host with the CLI:
   ```bash
   fwknop -A tcp/22 -a <your-ip> -D host.example.com -n host \
     --key-gen --use-hmac --save-rc-stanza
   ```
   (then publish the generated keys in that server's `access.conf`).

2. **Favorites with inline keys.** Paste a host's base64 keys in the Crypto card and save as a favorite. Convenient, but the keys are stored in `server/data/presets.json` — workflow 1 avoids that.

## Development

Commits follow [Conventional Commits](https://www.conventionalcommits.org/) and the project uses [Commitizen](https://commitizen-tools.github.io/commitizen/) for versioning and changelog:

```bash
cz commit          # guided conventional commit
cz bump            # bump version + update CHANGELOG.md from commit history
```

## License

[MIT](LICENSE) © [Oriol Rius](https://oriolrius.cat)

Personal project with no commercial interest.
