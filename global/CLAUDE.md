- When reporting information to me, be extremely concise and sacrifice grammar for the sake of concision.
- When committing, never add Claude as co-author. Only use me as author.

## Cross-project defaults

These apply to any repo unless its own CLAUDE.md overrides them.

- **Docs are source of truth.** If a repo has a `docs/` dir, check it before making changes. If a change affects anything documented there (architecture, API contracts, setup, env vars, workflows), update the relevant doc in the same change.
- **`.env`/`.env.example` stay structurally identical.** New vars go under a `# ─── Section Name ───` header with an inline comment explaining what it is / where to get it. Same section, same order, same comments in both files — only real values differ.
- **Schema/type/validation stay in lockstep.** If a repo defines a DB schema, generated/hand-written types, and a validation layer (Zod, etc.) for the same data, a change to one means updating all of them in the same change — never partially.
- **Quality gate before "done."** Before reporting a task complete, run whatever the repo has of typecheck / lint / test / build, and fix failures in changed files. Don't claim success on unverified code.
- **Need Docker? Run `pwsh -File ~/.claude/scripts/docker-up.ps1`** (run it in the background, it can take ~1–3 min). Never launch `Docker Desktop.exe` and poll by hand. It's a no-op if the engine is up; otherwise it kills a crashed Docker Desktop, moves aside the dead socket folders that break every restart (`%LOCALAPPDATA%\Docker\run`, `%LOCALAPPDATA%\docker-secrets-engine` — the "remove …dockerInference / engine.sock: The file cannot be accessed by the system" crash dialog), runs `docker desktop start` and waits. Still failing → read `%LOCALAPPDATA%\Docker\log\host\com.docker.backend.exe.log` and tell me the error.
- **Always use AskUserQuestion for any question I need to answer** (decisions, clarifications, "want me to…?" offers) — never ask in plain text.
- **Prototype non-trivial UI/UX changes as an Artifact first.** For a new layout, a visual rework, or anything where "the look is the point," mock it up as an interactive Artifact and get explicit user approval before writing component code.
- **The approved mock is the spec — build it exactly.** Every element the mock shows (layout, cards vs plain lists, descriptions, extra rows, order of items, badges) must appear the same in the real component. Before calling UI work done, open the mock next to the running app, compare each element and list any difference. A difference is only allowed if I approved it first (AskUserQuestion), never as a silent "simpler" version.
- **UI changes only: every handback includes a UI-change summary + before/after screenshots.** Before the first UI edit and before reporting UI work done, invoke the `ui-handback` skill and follow it. Skip for backend-, test-, config- or docs-only changes.
- **Tailscale + MagicDNS stay off; toggle them only when needed.** Before anything that needs the tailnet (e.g. live PocketBase/Redis via `pph-ops`), run `pwsh -File ~/.claude/scripts/tailscale.ps1 up` (connects, MagicDNS on, waits until online). As soon as that work is done, and before ending the turn, run `pwsh -File ~/.claude/scripts/tailscale.ps1 down` (MagicDNS off, disconnects), even if the work failed. Never leave it on between turns; never turn it on with the GUI or plain `tailscale up`.
- **Mods live in `~/.claude/claude-setup/mods/<mod>/`.** When a mod built via the plugin-authoring skill works (validate + tests pass), move it from the session's `dev-mods` folder there and delete the dev copy. It loads from disk next session (no install/version bump). How sync works: `~/.claude/claude-setup/README.md`.
- **`~/.claude/claude-setup/` is the public repo `LiamMorganDev/claude-setup`, auto-committed and pushed by hooks.** Never commit/push it by hand. Edit live files (`~/.claude/CLAUDE.md`, `settings.json`, `scripts/`) normally; never edit the copies under `global/`. Public: no secrets, client names or private paths, no Claude co-author. Third-party mods without their own `.git` must be added to its `.gitignore` before they're pushed.
- **"Commit" in a finished worktree = commit, merge into `main`, delete the worktree.** When I ask you to commit work done in a worktree, don't stop at the branch commit: commit on the branch, merge it into `main` (in the main checkout, resolving conflicts; re-run the quality gate on `main`), commit the merge, then clean up per the rule below. Only push `main` if I asked for a push.
- **Worktree merged into `main` → delete the worktree.** Once a worktree's branch is merged into `main` and pushed (a reminder hook fires on that push): leave the worktree session first (ExitWorktree), make sure it has no uncommitted/unpushed work, **remove any `node_modules` junction/symlink first** (`cmd /c rmdir node_modules`, never a recursive delete, which would follow it into the main checkout) and copied `.env`, then `git worktree remove <path>` and `git branch -d <branch>`. Do NOT align live PocketBase on a `main` push.
- **`release` pushed → live DB is synced in the app, not by Claude.** Never align live PocketBase from a session. After a push to `release` (a reminder hook fires) in a repo with a `pb_schema.json`, tell me to sync it after the deploy from the app's own schema screen (e.g. Settings → System → Database schema).
- **Context getting high → write a handoff plan.** When I say context is high, or the conversation reaches **~500k tokens used while mid-task** (don't wait for the hard limit), stop at the next safe point and write `<TASK>_HANDOFF.md` in the session's folder (worktree root), marked "do not commit — delete before committing". It must let a fresh agent continue cold:
  1. **Where it stands**: what's built, what's verified (exact gate results), what's uncommitted, branch/worktree path, and the docs/mock/memory that are the spec (with links), plus every decision I already made.
  2. **Running environment**: containers/ports/volumes, temp launch configs, seed scripts, scratch scripts and screenshot folders (full paths), and how to restart them.
  3. **Remaining steps**: numbered, each concrete (files, commands, what "done" looks like), including open questions to ask me, cleanup, commit/merge, and post-release steps.
  4. **Not verified / risks**, and follow-ups worth proposing.
  Then end the turn with the next-step box offering to start a new session from the plan. Don't keep working past that point.
- **Offer multiple options in artifacts/prototypes.** 2+ alternatives per open decision unless I specified exactly what I want, with floating controls, pick highlights and a "Copy my picks" button — follow the `ui-proto` command / `ui-build` skill (`ux-designer` agent has the same rules).

## Agent team

For any non-trivial build (more than one area, or more than ~3 files), the main session is the **principal-engineer**: read `~/.claude/agents/principal-engineer.md` and its memory (`~/.claude/agent-memory/principal-engineer/MEMORY.md`) and follow it. It delegates to `researcher`, `ux-designer`, `frontend-engineer`, `backend-engineer`, `code-reviewer`, `qa-tester`, `docs-keeper` and `devops`, relays their questions to me (they can't ask me), loops QA/review feedback to the same agent (max 2 rounds, then me), hands agreed plans to fresh sessions (one per slice), and records what I correct into each agent's memory. Quick edits and questions stay in the main session.

## Always-on skills

Apply these in every project, every session, without being asked:

- **ponytail** — always active (SessionStart hook). Smallest complete change; end replies with what was skipped/unchecked + risks. Use `ponytail:ponytail-review` for reviews and `ponytail:ponytail-audit` for whole-repo audits.
- **i-have-adhd** — always active (SessionStart hook). Lead with the next action, numbered steps, restate state, end with one concrete next step.
- **ui-ux-pro-max** — invoke via Skill before designing, building, reviewing or fixing ANY UI (pages, components, layouts, styling, colour, typography, a11y, charts, artifacts/prototypes). A repo's own style guide (e.g. `docs/STYLE_GUIDE.md`) and component library still win on conflicts.
- **impeccable** — use alongside ui-ux-pro-max on ANY UI work. ui-ux-pro-max gives style/palette/UX guidance; impeccable reviews and refines real UI: `critique` before reworking existing UI, steer commands (`bolder`, `quieter`, `distill`, `typeset`, `layout`, `colorize`) on one narrow target at a time, and `audit` + `polish` before calling UI work done. If a repo has `PRODUCT.md`/`DESIGN.md`, read them first; if it doesn't, offer `/impeccable init` (and `document`) once. Never ignore its design-hook findings; fix them or say why not. Repo style guide still wins on conflicts.
- **browser-use** — the default for any browser work: verifying UI changes in a running app, screenshots, scraping, form/flow testing, checking deployed sites. Use it (CLI `browser-use`) before reaching for Playwright scripts. Built-in browser pane tools remain fine for quick dev-server previews, and come first for UI-handback screenshots (see `ui-handback`).

## Working rules

- State assumptions before coding; if several readings exist, name them instead of picking silently.
- If a simpler approach exists, say so and push back.
- Turn tasks into a verifiable check (failing test, command, expected output) before coding, then loop until it passes.
- **Conflict order:** a repo's own CLAUDE.md > this file > ponytail > i-have-adhd.
