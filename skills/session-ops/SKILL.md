---
name: session-ops
description: Liam's procedures for Docker, Tailscale, worktree commit/merge/cleanup, release → live DB sync, context handoff plans, and mods / the claude-setup repo. Use before starting Docker, touching the tailnet (pph-ops, live PocketBase/Redis), committing or merging a worktree, after a push to main or release, when context is high (~500k) or the user says so, or when building or moving a mod.
---

# Session ops

## Docker
Run `pwsh -File ~/.claude/scripts/docker-up.ps1` in the background (1–3 min). Never launch `Docker Desktop.exe` and poll. No-op if the engine is up; otherwise it kills a crashed Docker Desktop, moves aside dead socket folders, runs `docker desktop start` and waits. Still failing → read `%LOCALAPPDATA%\Docker\log\host\com.docker.backend.exe.log` and report the error.

## Tailscale
Off by default. Before tailnet work: `pwsh -File ~/.claude/scripts/tailscale.ps1 up`. As soon as it's done, and before the turn ends (even on failure): `pwsh -File ~/.claude/scripts/tailscale.ps1 down`. Never leave it on between turns; never use the GUI or plain `tailscale up`.

## "Commit" in a finished worktree
1. Commit on the branch.
2. Merge into `main` in the main checkout, resolve conflicts, re-run the quality gate on `main`, commit the merge.
3. Clean up (below), unless the session runs in that worktree. Push `main` only if asked.

## Worktree cleanup (after merge into `main`)
**Session running in its own worktree (cwd under `.t3/worktrees/`, or ExitWorktree can't leave it): skip cleanup and don't mention it.** The thread needs that folder for follow-ups. Merged leftovers are removed later from another session (e.g. a repo's `/ship`). Otherwise:
1. Leave the worktree session (ExitWorktree). Check no uncommitted/unpushed work.
2. Remove the `node_modules` junction with `cmd /c rmdir node_modules` (never a recursive delete: it follows into the main checkout) and any copied `.env`.
3. `git worktree remove <path>` then `git branch -d <branch>`.
Do NOT align live PocketBase on a `main` push.

## `release` pushed
Never align live PocketBase from a session. In a repo with `pb_schema.json`, tell the user to sync it after the deploy from the app's schema screen (e.g. Settings → System → Database schema).

## Context handoff (~500k tokens mid-task, or user says context is high)
Stop at the next safe point. Write `<TASK>_HANDOFF.md` in the session folder (worktree root), marked "do not commit — delete before committing", so a fresh agent can continue cold:
1. **Where it stands**: built, verified (exact gate results), uncommitted, branch/worktree path, spec docs/mock/memory (links), every decision the user made.
2. **Running environment**: containers/ports/volumes, temp configs, seed/scratch scripts, screenshot folders (full paths), how to restart.
3. **Remaining steps**: numbered, concrete (files, commands, what "done" looks like), open questions, cleanup, commit/merge, post-release steps.
4. **Not verified / risks**, follow-ups.
End the turn offering to start a new session from the plan. Don't keep working.

## Mods and claude-setup
- Mods live in `~/.claude/claude-setup/mods/<mod>/`. When a mod built with plugin-authoring passes validate + tests, move it there from the session's `dev-mods` and delete the dev copy. Loads next session, no install/version bump. Sync details: `~/.claude/claude-setup/README.md`.
- `~/.claude/claude-setup/` is the public repo `LiamMorganDev/claude-setup`, auto-committed and pushed by hooks. Never commit/push it by hand. Edit live files (`~/.claude/CLAUDE.md`, `settings.json`, `scripts/`), never the copies under `global/`. Public: no secrets, client names or private paths, no Claude co-author. Third-party mods without their own `.git` go in its `.gitignore` before they're pushed.
- Skills kept out of the default list live in `~/.claude/skill-packs/<pack>` (load with `claude --add-dir`); see its README.
