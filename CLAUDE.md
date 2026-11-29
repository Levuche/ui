# Claude Code notes for this repo

This repo is `@levuche/ui`, the creator page blocks and the edit-in-place pieces. It is public: never commit secrets, tokens, client or
account ids, emails or anyone's personal data.

## Start here

1. Read the skill `levuche-skills`, then `levuche-map`. If your Skill tool
   doesn't list them (a session started above the repo doesn't see them),
   read `.claude/skills/<name>/SKILL.md` in this repo directly.
2. Read README ("Adding a block", "Branches and releases") and `.github/CONTRIBUTING.md`.
3. Load the skills for the job (each one's description says when).

## The rule

Whenever you fix, decide or find out something another session could run
into, **update the matching skill in the same pull request** as the work,
and say so in the PR under What changes. Skills live in
`.claude/skills/<name>/SKILL.md`. Shared skills are copies; their canonical copy is in `Levuche/design`.
If you change one here, make the same change there (see `levuche-skills`).

## This repo's own skills

| Skill       | Use it for                                                                                   |
| ----------- | -------------------------------------------------------------------------------------------- |
| `ui-blocks` | The registry, the rules every block follows, look props, editing in place, stories and tests |

Shared skills (same in every Levuche repo, listed in
`.claude/skills/shared.txt`): `levuche-skills`, `levuche-map`,
`levuche-brand`, `levuche-design-system`, `levuche-release`,
`levuche-live-check`, `levuche-sign-in-billing`, `buildbase`, `cloudflare`,
`github`, `stripe-checkout`, `google-analytics`, `nextjs`, `testing`.

## Before you push

Branch `type/short-name` from `dev` (feature, fix, hotfix, chore, docs,
ci), run `npm run check && npm run build`, `npm run test:e2e`, `npm run test:stories`, open a PR into `dev` with the template filled. The
owner merges.
