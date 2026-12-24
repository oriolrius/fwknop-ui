---
title: Browser public IP
group: Getting started
order: 5
summary: Choose the correct address and troubleshoot browser IP detection.
---

# Browser public IP

Use **Simple** for routine requests. Load a favorite at the top, check the destination, service and allowed IP, then select **Send SPA packet**. History appears below the result. **Advanced** retains the full client form and shares the same settings. Additional active settings appear in Simple without exposing key values.

**Use browser IP** contacts the configured public IP service directly from the browser. The service must return a plain-text IPv4 and allow the console origin through CORS. No session cookies or referrer accompany this lookup. The button fills the explicit allowed address (`-a`); it never sends a knock. A failed or invalid response leaves the previous address unchanged. With a VPN or proxy, verify that SSH uses the same public address.

The official build uses `https://ip.joor.net/`. Self-hosted forks can change the resolver in `web/src/api.ts`. Backend resolution (`-R`) identifies the backend's outgoing address instead.

**Debug → Show generated command** reveals the redacted command. A successful send does not confirm firewall acceptance. The countdown is only an estimate.

Permissions remain enforced by the API: read permits viewing, knock permits sending, and write permits saving/deleting favorites and clearing history. These permissions do not grant remote filesystem access.

For the full illustrated flow, see [Console walkthrough](/docs/getting-started/console-tour).

## Lookup troubleshooting

- A blocked network request, timeout or CORS rejection leaves the old IP intact.
- The service must allow the exact console origin, including its scheme and port.
- Localhost and self-hosted origins need their own allowlist entry or resolver.
- The lookup accepts a plain-text IPv4. An IPv6-only response fails validation.
- The browser lookup differs from `-R`: that option runs on the backend.
