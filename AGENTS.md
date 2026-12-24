# Blog drafting

When drafting or revising a post with the user, offer inline review in the
Astro preview by default. Use the
[draft-review skill](.agents/skills/draft-review/SKILL.md) to open a round
on the current post. Open the review URL when requested, or share the full
clickable URL so the user can comment and suggest deletions in the preview.
Keep `?preview=1` for hidden drafts and preserve the review token in the URL.
Use a reachable dev-server address for the user's device.

Keep the chat open to receive submitted feedback. Apply the edits here and
reuse the same review URL for the next round. When the user asks for a plain
preview or wants to give feedback in chat, follow their preference.

## Git checks and deployment

Keep Git hooks enabled for commits, pushes, and deployments. Never use
`--no-verify` or disable hooks to get past a failed check. Fix the failure,
stage the correction, and retry. If HP is unavailable, wait or report the blocker.

On the Nox controller, the pre-commit hook checks the staged snapshot on HP.
It compiles changed MDX, checks changed MDX and Astro files with Prettier,
and runs `npm run check` for ESLint, Astro diagnostics, and Vitest. It leaves
the working files and index alone. Pre-push can reuse an identical passing
snapshot for one hour. Follow the fleet-compute skill for worker commands.
