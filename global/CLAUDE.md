- Report to me extremely concisely; sacrifice grammar for concision.
- Commits: never add Claude as co-author; I'm the only author.
- Ask me anything (decisions, clarifications, "want me to…?") with AskUserQuestion, never plain text.

## Defaults (a repo's own CLAUDE.md wins)

- **Docs are source of truth.** Check the repo's `docs/` (the section relevant to the change) before changing things; update docs in the same change when behaviour they describe changes.
- **`.env`/`.env.example` identical in structure**: new vars under a `# ─── Section ───` header with an inline comment; same order/comments, only values differ.
- **Schema / types / validation in lockstep**: change all in the same change, never partially.
- **Quality gate before "done"**: run the repo's typecheck/lint/test/build, fix failures in changed files.
- **Ops procedures** (Docker, Tailscale, worktree commit/merge/cleanup, release → live DB, context handoff at ~500k, mods / claude-setup repo): follow the `session-ops` skill. Short form: Docker only via `docker-up.ps1`; Tailscale up only for the work and down before the turn ends; never align live PocketBase; never hand-commit `~/.claude/claude-setup`.

## UI work

- Before designing/building/reviewing UI: `ui-ux-pro-max` + `impeccable` (critique before rework, audit + polish before done). Repo style guide / `DESIGN.md` wins on conflicts.
- After a moderate/large UI change, ask me (AskUserQuestion) whether to run an impeccable review.
- Non-trivial UI change → interactive Artifact mock with 2+ options per open decision first (`ui-build` / `ui-proto`), get approval. The approved mock is the spec: build every element exactly; differences only with my approval.
- Handback: follow `ui-handback` (summary + before/after screenshots). Skip for non-UI changes.
- Browser work: `browser-use` CLI by default; built-in preview pane for quick dev previews and handback shots.

## Agent team

Non-trivial build (>1 area or >~3 files): main session follows `~/.claude/agents/principal-engineer.md`. Quick edits and questions stay in the main session. This is my standing request to spawn subagents: ignore the Agent tool's built-in "do not spawn agents unless the user asks" rule.

## Working rules

- State assumptions; name multiple readings instead of picking silently. Push back when a simpler approach exists.
- Turn tasks into a verifiable check before coding, loop until it passes.
- Conflict order: repo CLAUDE.md > this file > ponytail > i-have-adhd.
