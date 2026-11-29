# A fresh clone: does the agent trust the folder?

Both agents load parts of a folder only after the human has confirmed it once, interactively.
**As of 2026-11-29**, read live in the documentation of Claude Code (`code.claude.com/docs`,
"Project allow rules and workspace trust", "What runs before you trust a folder") and of Codex
(`developers.openai.com/codex/config-advanced`), measured with Claude Code 2.1.332 and Codex 0.160.0.

## What goes wrong without it

- **Claude Code** ignores `permissions.allow` of `.claude/settings.json` in a folder that is not
  confirmed. The kit's commands (`node .ara/tools/...`) are then not on the allowed list. In an
  interactive session Claude Code asks for every call. In `claude -p` and in the SDK there is no
  dialog and nobody to ask: the call is refused, and a loop that waits for a kit command stands
  still. Claude Code prints one warning, `Ignoring N permissions.allow entries ... this workspace has
  not been trusted`, to the error output, where a script rarely looks. The hooks of the kit (the
  guard) still run.
- **Codex** loads in an unconfirmed folder neither `.codex/config.toml` (network, interview tool),
  nor the hooks (the guard), nor the rules. `ssh` and `npm` fail, and nothing stops a dangerous command.
  Details: `.ara/knowledge/codex.md`.

## What the kit does about it

The kit does not edit the configuration of the agents, neither `~/.claude.json` nor
`~/.codex/config.toml`: they are files of the human and of the agents. It reads them and names the one
handgrip:

1. `node .ara/tools/trust.mjs` says per agent: confirmed, NOT confirmed, or cannot be read. `--json`
   gives it as data.
2. `check-environment.mjs` (round 1 of `/init`) reports the same and lists the missing handgrip
   under "Open".
3. A start hook in `.claude/settings.json` (`trust.mjs --hook`) runs at the start of every Claude Code
   session, also under `claude -p`, and puts the handgrip into the agent's context when the folder is
   not confirmed. It says nothing when it is. This is how an unconfirmed clone says what is missing
   **before** the first kit command, and not by a silent refusal.

## The one handgrip (for the human)

Open a terminal in the kit folder, start `claude` once with no further words, and answer "Do you
trust this folder?" with yes. After that `claude -p` and the kit commands run there. For Codex the same
with `codex`, then confirm the hooks too ("Trust all and continue").

Claude Code keys the confirmation on the root of the Git repository, in a worktree on the main
checkout's root. A clone elsewhere, a moved folder or a second clone needs the handgrip again.
Trusting a parent folder does not count for the allowed commands.

## What you do as the agent

- At the start, if the hook or `trust.mjs` says "NOT confirmed": **say it in one plain sentence
  before anything else**, with the handgrip, and do not try the kit commands in a loop.
- **Do not write `hasTrustDialogAccepted` into `~/.claude.json` for the human.** The documentation
  names it as a way for scripts, but it is the human's decision about the folder, so the human makes it,
  by the dialog. Only if the human asks for exactly that and names the folder, say what you will
  write and write that one key.
- For a script that must run without the dialog, `claude -p --setting-sources user` does not read the
  project's settings at all: the kit's commands must then be allowed in the user settings.

## Two causes, both fixed in 0.92.0

1. **The folder is not confirmed.** The kit now says so (above).
2. **The rule itself did not match.** `Bash(node .ara/tools/:*)` means `node .ara/tools/ *`, with a
   space after `tools/`, so `node .ara/tools/remote.mjs` never matched, not even in a confirmed
   folder (measured: `uname` ran, `node .ara/tools/...` was refused with "This command requires
   approval"). The rule is now `Bash(node .ara/tools/*)`, and the self-test fails if it goes back.

## Proof

Fresh clone of the branch in a new folder, Claude Code 2.1.332, `claude -p`, Orin over `ssh`:

- Not confirmed: the stderr warning "Ignoring 22 permissions.allow entries ... this workspace has not
  been trusted"; `claude -p` refused the kit command and stopped. The start hook put the handgrip into the
  agent's context (`hook_response` of `SessionStart`, also under `-p`), so the agent names it.
- After the handgrip (`claude` once in tmux, "Yes, I trust this folder"): `trust.mjs` said "confirmed",
  and `node .ara/tools/remote.mjs --device orin --command hostname` returned the Orin's answer with
  return code 0.
- Codex 0.160.0 in the same unconfirmed clone: `ssh` failed with "Operation not permitted" (the network
  setting of `.codex/config.toml` is not loaded), as described in `.ara/knowledge/codex.md`.
