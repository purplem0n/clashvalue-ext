# Agent instructions

## Tooling

- Use **Bun** only: `bun install`, `bun run <script>`. Avoid npm, pnpm, and yarn unless the user asks otherwise.
- Scripts: `dev` / `build` / `zip` (WXT); `compile` for `tsc --noEmit`.

## Browser work

Use the user’s real Chrome (sessions, logins) — not WebFetch or headless automation.

1. Read **[browse.md](./browse.md)** and use the **`user-browse`** MCP (`execute`, `status`, `tabs`).
2. User shorthand: `@browse.md open <url> and <task>`.
3. Static public pages with no login: WebFetch is OK.

## Code changes

- WXT browser extension; match existing layout and conventions.
- Small, focused diffs; verify with `bun run compile` when you touch TypeScript.