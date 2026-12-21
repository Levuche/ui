# Notes for AI coding agents

Any AI agent working in this repo (Claude Code, Codex, Cursor, Copilot or
another) follows `CLAUDE.md`: read it first. In short:

1. **Find or open the issue.** Search the open and closed issues (and the
   `pending:` labels) for the work. Link the one that fits; open one only
   when none does. Keep it current as you go: scope, settings and
   variants, the scenario table with results, the pull requests in every
   repo, and what's left.
2. **Read the skills before you build.** The shared skills live in
   `Levuche/design` (`.claude/skills/`; `npm run skills` copies them into
   this repo's `.claude/skills/`): `levuche-skills`, `levuche-map`,
   then `levuche-new-section` for any section, component or setting. This
   repo's own is `.claude/skills/ui-blocks/SKILL.md`. Look at two or three
   blocks like yours first and copy their shape.
3. **Follow the checklist.** `levuche-new-section` lists every step in this
   repo, the app and levuche.com, and its "Test every scenario" table is
   what every component is tested in: data, words, sizes, screens, buttons,
   loading and states, motion, themes, languages and direction, no script,
   accessibility, editing, bad input and old pages. `ui-blocks` "Test
   every scenario in ui" says where each one is checked here.
4. **Don't build ahead.** Work labelled `pending: selling` waits for the
   selling base (Levuche/app#340) and the owner's go.
5. **Public repo.** Never commit secrets, tokens, client or account ids,
   emails or anyone's personal data.

Before you push: branch `type/short-name` from `dev`, run
`npm run check && npm run build`, `npm run test:e2e` and
`npm run test:stories`, and open a pull request into `dev` with the
template filled, the scenario table included.
