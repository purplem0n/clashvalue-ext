# browse.md

```text
@browse.md open <url> and <task>
```

Example: `@browse.md open https://example.com and inspect HTML structure for scraping.`

## Agent: use this MCP only

- **MCP:** `user-browse` (OpenCode Browse — user's real Chrome, not WebFetch / headless).
- **Main tool:** `execute` — Playwright JS on the attached tab.
- **Other tools when needed:** `status`, `session_adopt` (use my open tab), `session_reset` (done), `handoff(msg)` (login / 2FA / captcha — never solve captcha).

## `execute` basics

```js
await page.goto(url, { waitUntil: "domcontentloaded" });
// inspect: await snapshot()  or  return await page.content()
// click: await ref('e12').click()  or  page.getByRole(...)
return { url: page.url(), title: await page.title() };
```

- **Scrape / structure:** `page.content()`, `snapshot({ find: '...' })`, or `page.locator(...).evaluateAll(...)` — verify with `page.url()` after navigation.
- **Bad CSS:** IDs starting with a digit (`#50707834`) — use `tr.athing` / xpath, not `#id`.

## Rules

1. Inspect → act → verify (don't trust a click alone).
2. No passwords in `execute`; use `secrets_list` + `secrets.type(locator, name)` if configured.
3. If browse fails: `status` or `browse doctor`.
