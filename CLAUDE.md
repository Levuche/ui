# Claude Code notes for this repo

This repo is `@levuche/ui`, the creator page blocks and the edit-in-place pieces. It is public: never commit secrets, tokens, client or
account ids, emails or anyone's personal data.

## Start here

1. Read the shared skills `levuche-skills`, then `levuche-map`. They live
   only in `Levuche/design`, and `.claude/shared-skills.mjs` copies them
   into this repo's `.claude/skills/` (git-ignored) at the start of every
   session, from `../design` when it's beside this repo or from a clone in
   `.claude/.design-cache` (design#100). So your Skill tool lists them
   with this repo's own. If it doesn't (a session started above the repos
   runs no hook), run `npm run skills` and read
   `.claude/skills/<name>/SKILL.md`. The copies are replaced on every run:
   change a shared skill only in `Levuche/design`.
2. Read README ("Adding a block", "Branches and releases") and `.github/CONTRIBUTING.md`.
3. Load the skills for the job (each one's description says when).

## The rule

Whenever you fix, decide or find out something another session could run
into, **update the matching skill in the same pull request** as the work,
and say so in the PR under What changes. This repo's skills live in
`.claude/skills/<name>/SKILL.md`. A shared skill lives only in
`Levuche/design`: change it there, in a PR into `main`, and link that PR
from this one (see `levuche-skills`).

## A new section isn't done at the component

Before adding or changing a section, a component or a setting, read the
shared skill `levuche-new-section` and do every step it lists for this
repo: words in six languages, registry entry, export, gallery, a story
with a play test, tests, the no-script result, README, CHANGELOG and the
`ui-blocks` skill. Then say in the pull request which steps in the app and
on levuche.com are left (editor list, help guide, agent catalog, component
doc, share picture), with an issue for each. Nobody should have to ask.
Work for a module that isn't built yet (selling) stays pending: don't
build ahead of it.

Every component is tested in the scenarios in `levuche-new-section`
"Test every scenario" (`ui-blocks` says where each is checked here), and
each piece of work has one issue, linked or opened first and kept current.
`AGENTS.md` says the same for agents that don't read this file.

## This repo's own skills

| Skill       | Use it for                                                                                   |
| ----------- | -------------------------------------------------------------------------------------------- |
| `ui-blocks` | The registry, the rules every block follows, look props, editing in place, stories and tests |

Shared skills (in `Levuche/design`, used by every repo): `levuche-skills`, `levuche-map`,
`levuche-brand`, `levuche-design-system`, `levuche-release`,
`levuche-new-section`,
`levuche-live-check`, `levuche-design-sense`, `levuche-sign-in-billing`, `buildbase`, `cloudflare`,
`github`, `stripe-checkout`, `google-analytics`, `nextjs`, `testing`.

## Before you push

Branch `type/short-name` from `dev` (feature, fix, hotfix, chore, docs,
ci), run `npm run check && npm run build`, `npm run test:e2e`, `npm run test:stories`, open a PR into `dev` with the template filled. The
owner merges.
