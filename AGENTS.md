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

## Versioning

Update `"version"` in `package.json` (which WXT uses for the extension manifest) when making changes, using semver based on the size and significance of the change:

- **Patch** (`x.y.Z`): small bug fixes, tweaks, or minor internal updates.
- **Minor** (`x.Y.0`): new features, notable enhancements, or meaningful behavior changes.
- **Major** (`X.0.0`): breaking changes, major rewrites, or large milestone releases.