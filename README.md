# Promptopolis

A desktop app that drives the Claude Code you already have and shows your parallel agents as a
map. Each project is a building, each kind of work is a room, and permission prompts are
encounters you actually read.

Promptopolis runs entirely on your machine. It launches your own installed, already-signed-in
`claude` and never sees, stores or proxies a credential. There is no server and no account.

> Status: early development (Phase 2 of 4 done). Not packaged yet. Run it from source.
>
> Promptopolis was called PokeHub during early development. The rename is in progress, so the
> repo name, package name and some code and docs still say PokeHub.

## Run from source

Prerequisites: Node 22.6+ (see `.nvmrc`), and Claude Code installed and logged in.

```sh
npm ci          # also downloads the Electron binary (postinstall)
npm run dev     # opens the app
```

## Develop

```sh
npm run check   # typecheck + lint + format check + tests (CI runs this on every PR)
npm run build   # production bundle
npm run spike -- --cwd <repo> --class Builder --prompt "…"   # headless pipeline run
```

- [`VISION.md`](VISION.md): what Promptopolis is and the decisions behind it.
- [`docs/STANDARDS.md`](docs/STANDARDS.md): how code in this repo is written.
- [`docs/PROGRESS.md`](docs/PROGRESS.md): running record of what's done and what's next.

---

Not affiliated with or endorsed by Nintendo, Game Freak or The Pokémon Company. All art is
original or CC0. Built on the Claude Agent SDK; powered by Claude.
