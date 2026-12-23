import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import * as ui from '../src';
import { isSafeColor } from '../src/system/safe-color';
import * as theme from '../src/system/theme';

/*
 * A screen that only checks or compares colours, or draws a link, doesn't
 * download the free font catalogue (over 400 KB, read by the theme's file).
 * No browser: these read which files each file imports.
 */

const file = (path: string) =>
  fileURLToPath(new URL(`../src/${path}`, import.meta.url));

/** Every file `path` brings with it, types left out, as they never run. */
function broughtBy(path: string): string[] {
  const seen = new Set<string>();
  const next = [file(path)];
  while (next.length) {
    const from = next.pop()!;
    if (seen.has(from)) continue;
    seen.add(from);
    const imports = readFileSync(from, 'utf8').matchAll(
      /^(?:import|export)\s+(?!type\b)[^;]*?from\s+'(\.[^']+)'/gm
    );
    for (const [statement, target] of imports) {
      // `import { type A, type B }` brings nothing either.
      const names = /\{([^}]*)\}/.exec(statement)?.[1];
      const kept = names
        ?.split(',')
        .map((name) => name.trim())
        .filter((name) => name && !name.startsWith('type '));
      if (kept && !kept.length) continue;
      const at = resolve(dirname(from), target!);
      const found = [`${at}.ts`, `${at}.tsx`, `${at}/index.ts`].find(
        existsSync
      );
      expect(found, `${from} imports ${target}`).toBeTruthy();
      next.push(found!);
    }
  }
  return [...seen];
}

test('the colour check stands alone, under its own address', () => {
  expect(broughtBy('system/safe-color.ts')).toEqual([
    file('system/safe-color.ts'),
  ]);
  const { exports } = JSON.parse(
    readFileSync(new URL('../package.json', import.meta.url), 'utf8')
  ) as { exports: Record<string, string> };
  expect(exports['./safe-color']).toBe('./src/system/safe-color.ts');
  // The addresses it had keep working, and give the same check.
  expect(ui.isSafeColor).toBe(isSafeColor);
  expect(theme.isSafeColor).toBe(isSafeColor);
  expect(ui.schemeTheme).toBe(theme.schemeTheme);
});

test('colours and links bring no font catalogue', () => {
  const catalogue = file('system/font-catalogue-data.ts');
  // The walk does find it where it is used.
  expect(broughtBy('system/theme.tsx')).toContain(catalogue);
  for (const path of [
    'system/contrast.ts',
    'system/background.ts',
    'system/badge.ts',
    'system/name-style.ts',
    'system/social.ts',
    'system/surface.ts',
    'system/overlay.ts',
    'atoms/link.tsx',
    'atoms/button.tsx',
  ]) {
    expect(broughtBy(path), path).not.toContain(catalogue);
  }
});
