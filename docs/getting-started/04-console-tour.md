---
title: Console walkthrough
group: Getting started
order: 4
summary: Follow a request from a favorite to IP selection, transmission and history.
---

# Console walkthrough

This guide complements [How it works](/docs/getting-started/how-it-works),
[Set up a host](/docs/getting-started/set-up-a-host) and
[Access a service](/docs/getting-started/access-services).
Keep those guides for the protocol, server setup and CLI examples.

All captures use fictional profiles and documentation IP addresses. The result
capture uses a local simulation. No packet reaches a real server.

## 1. Start with a favorite

![Favorites above the Simple form, with Example SSH selected](../assets/simple-favorites.png)

1. Open **Knock**.
2. Select a favorite at the top. This loads its settings; it does not send a packet.
3. Check the service and IP each time. A saved IP can become stale after a network change.

With no favorites, select **Server profile**. This name refers to a stanza in the
backend's `~/.fwknoprc`. Keys stay in that file. A favorite stores form settings;
a profile supplies fwknop settings and keys. They are different objects.

Select **Save favorite** after configuration and enter a useful name, such as
`Example SSH`. The delete icon removes the favorite, not the server profile.
Inline keys in a saved favorite remain in backend storage. Prefer a profile with
keys in the rc file.

## 2. Check the destination and service

**Destination** means the SPA server. Leave it blank to use the selected profile's
server. A non-empty value overrides the profile. **Service** means the access
request, such as `tcp/22` for SSH or `tcp/443` for HTTPS. The shortcut buttons fill
this field; they do not send a request.

The SPA transport port and the service port are different. The client commonly
sends the SPA packet to UDP 62201 to request access to TCP 22.

## 3. Choose the IP that receives access

![Explicit allowed IP and Use browser IP button](../assets/browser-ip.png)

1. Select **Use browser IP** for the public IPv4 of the browser's network path.
2. Check the value in **IP that receives access**.
3. Enter a different public IPv4 manually if another device needs access.

The lookup calls the project's own IP service from the browser. It sends no app
session cookies or referrer. It changes the explicit `-a` value and does not send
an SPA packet. A failed lookup leaves the old address intact.

A VPN, HTTP proxy or split tunnel can give the browser and SSH different public
addresses. Check the route used by the connecting application. This feature
supports IPv4. See [Browser public IP](/docs/getting-started/browser-ip) for
resolver details and CORS troubleshooting.

| IP choice | Address used | Appropriate use |
|---|---|---|
| Browser IP | Public IPv4 seen for the browser request | Connect from the same public network path |
| Manual IP (`-a`) | Address entered in the form | Authorize a specific device or network exit |
| Backend resolve (`-R`) | Public address resolved by fwknop on the backend | Connect from the backend's network path |
| Packet source (`-s`) | Source address seen on the SPA packet | Only with a compatible server policy |

## 4. Review, send and connect

1. Select **Review details** to inspect the requested transport, payload and key source.
2. Check any additional active settings listed in Simple mode.
3. Select **Send SPA packet** once.
4. Check the result, then connect with your normal SSH, browser or other client.

The backend executes the real fwknop client. **Sent** reports client completion.
It does not prove that the daemon accepted the packet or that the port opened.
The countdown is an estimate, not a remote firewall measurement. The server
controls the actual rule lifetime.

For packet construction without transmission, select **Advanced**, open its
**Advanced** group and enable **-T dry run (build, don't send)**. The send action
changes to **Build packet**. This still runs the client on the backend and needs
permission to execute a request.

## 5. Use Debug and history

![Simulated send result, expanded Debug command and history section](../assets/debug-history.png)

**Debug → Show generated command** starts closed. Open it to inspect or copy the
redacted command. Key values appear as `••••••`. The command follows the current
form, including changes made after a previous request.

**History** appears below the result. Select an entry to load its settings and
recorded result. This does not resend it. Recheck the IP, then select the send
button if you need a new request. **Clear history** removes saved records; it does
not close firewall ports or terminate connections.

## 6. Use Advanced when needed

![Advanced form with Target, Source IP and Crypto controls](../assets/advanced-settings.png)

Simple and Advanced share one set of options. A mode change does not reset them.
Simple lists additional active settings so hidden options do not disappear from
review. It lists setting names, not secret values.

| Group | Controls |
|---|---|
| Target | Destination, access request and rc stanza |
| Source IP | Explicit address, backend resolution or packet source |
| Crypto | HMAC, inline keys, digest and encryption mode |
| Transport | SPA port, protocol, source port, HTTP proxy and user agent |
| Advanced | Timeout, NAT, server command, GPG, rc file, verbosity and extra arguments |

Use **Reset** to clear the form back to its defaults. It does not delete favorites
or history. Keep server-specific settings consistent with the server policy.

## Permissions and common problems

| Message or symptom | Meaning and next step |
|---|---|
| Permission required: view requests | Ask the administrator for read access |
| Permission required: send access requests | Ask for knock permission; this also applies to dry runs |
| Permission required: manage favorites and history | Write permission covers app records, not remote filesystem writes |
| IP detection failed | Retry or enter the public IPv4 manually; do not assume the previous IP is current |
| Sent, but connection fails | Check allowed IP, service, server policy and server logs; use the existing host setup troubleshooting guide |
| Failed | Read the client output; check the rc profile, required fields and client installation |

The API enforces permissions. A visible button does not grant authorization.
Administrators map permission groups to IdP scopes in `auth.require`. The names
`read`, `knock` and `write` describe those groups.

For deployment examples, continue with [Hide SSH](/docs/use-cases/ssh-blocker) or
[Gate all services](/docs/use-cases/all-services-gate).
