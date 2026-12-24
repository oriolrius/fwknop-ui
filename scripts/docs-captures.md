# Documentation captures

The four current walkthrough captures use the real UI with fictional data from
`scripts/docs-preview.mjs`. The fixture intercepts API actions and browser IP
lookup. It never executes fwknop or forwards a request to the production API.

1. Run `npm --prefix web run build`.
2. Run `node scripts/docs-preview.mjs`.
3. Open `http://localhost:18879` in an isolated browser profile.
4. Select Example SSH and the dark theme.
5. Capture the favorites and Simple form as `simple-favorites.png`.
6. Select Use browser IP and capture the form as `browser-ip.png`.
7. Select Send SPA packet in this local fixture only. Open Debug and capture the
   result as `debug-history.png`.
8. Select Advanced and capture its groups as `advanced-settings.png`.
9. Stop the fixture after the captures.

The fixture IP `203.0.113.24`, host `spa.example.com` and execution results are
examples. The real browser IP feature uses the owned resolver in production.
Captures use a 1200 × 1100 CSS-pixel viewport. Device pixel ratio affects PNG size.

Earlier captures (`knock-dark.png`, `knock-light.png`, `spec-sheet.png`, `docs.png`)
remain for reference. Do not treat them as the current navigation layout.
