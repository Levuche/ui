<!-- Open pull requests into `dev`, from a branch named type/short-name (feature/, fix/, chore/, docs/, ci/, hotfix/). -->

Before: <!-- what a creator, a visitor or a developer saw until now -->

After: <!-- what they see with this change -->

How: <!-- a short paragraph: what changed in the code, and why this way -->

Closes #<!-- issue number -->

### Checklist

- [ ] `npm run check`, `npm run build` and the tests pass
- [ ] Uses `--site-*` tokens only, and works in light, dark and a creator's own theme
- [ ] A new block is built on `<Block>`, takes the look props, is in `src/system/registry.ts` and is exported from `src/index.ts`
- [ ] Words a visitor sees can be changed with a `labels` prop
- [ ] Links go through `SiteLink`; nothing a creator types can run code
- [ ] Works with a keyboard and a screen reader; tap targets are at least 40 px (44 px on touch)
- [ ] A story with a play function, on phone, tablet and desktop
- [ ] A new or changed section, component or setting has every step in `levuche-new-section` done for this repo (words in six languages, tests, README, CHANGELOG, skill), and the steps left in the app and on levuche.com are listed above with their issues
- [ ] Tested in every scenario in `levuche-new-section` "Test every scenario" (data, words, sizes, screens, buttons, states, motion, themes, languages, no script, accessibility, editing, bad input, old pages), with the table and its results above or in the issue
- [ ] No keys, tokens or private data in the code, stories or screenshots
